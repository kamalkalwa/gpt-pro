var requestInProgress = false, headers, init, globalChatData = {}, globalConversationItemsMappings = {};

importScripts('config.js');

function loadDataFromStorage(callback) {

  chrome.storage.local.get(['extractedData'], (data) => {
    console.log(data);
    callback(data.extractedData);
  });
}

// Load data from storage on extension startup
loadDataFromStorage(async (data) => {
  if (data && data.chatData) {
    console.log('Loading data from storage:', data);
    if(data.chatData) globalChatData = data.chatData;
    if(data.globalConversationItemsMappings) globalConversationItemsMappings = data.globalConversationItemsMappings;
  }
});

const CONVERSATION_API = CONFIG.CONVERSATION_API;

const uuidPattern = new RegExp(
  `([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$`
);

function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0,
      v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}



chrome.webRequest.onBeforeSendHeaders.addListener(
  function (details) {
    console.log(requestInProgress);
    console.log({ details });
    console.log({ init });
    if (!requestInProgress) {
      headers = {};
      for (const h of details.requestHeaders) {
        headers[h.name] = h.value;
      }

      init = {
        method: details.method,
        headers: headers,
        mode: 'cors',
        credentials: 'include',
        cache: 'default',
        redirect: 'follow',
        referrerPolicy: 'no-referrer-when-downgrade',
      };
    }
    console.log({ init });
    return { requestHeaders: details.requestHeaders };
  },
  { urls: ['*://*.openai.com/backend-api/conversation*'], types: ['xmlhttprequest'] },
  ['requestHeaders', 'extraHeaders']
);

chrome.webRequest.onCompleted.addListener(
  function (details) {

    (async () => {

      if (details.statusCode >= 200 && details.statusCode < 300 && details.method.toLowerCase() == 'get' && details.url.includes('/backend-api/conversations?')) {
        console.log(details.url);
        let response;
        console.log(requestInProgress);

        if (!requestInProgress ) {
          requestInProgress = true;
          console.log(requestInProgress);

          response = await fetch(details.url, init);
          response = await response.json();
          console.log({ response });
          let conversationItems = response.items;
          conversationItems.forEach(f => { if(f.id) globalConversationItemsMappings[f.id] = f });

          for (const id of Object.keys(globalConversationItemsMappings)) {
            let conversationUrl = `${CONVERSATION_API}/${id}`, latency = 2000;
            console.log({ conversationUrl });
            
            if(!globalChatData[id]){
              try {
                let data = await fetchWithRetry(conversationUrl, init);
                console.log({ data });
                globalChatData[id] = data;
                console.log({ globalChatData });
              } catch (error) {
                console.error('Error fetching:', conversationUrl, 'Error:', error);
              }
              latency += 2000;
              await new Promise((resolve) => setTimeout(resolve, latency));
            }
          }
          console.log({ globalChatData });
          console.log({ globalConversationItemsMappings });
          await new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({ action: 'chatData', success: true, chatData: globalChatData, globalConversationItemsMappings: globalConversationItemsMappings }, (result) => {
              if (result) {
                resolve(result);
              } else {
                reject(result)
              }
              return true; // Required to use sendResponse asynchronously.
            });
          });
          console.log({ globalChatData });
        }
      } else if (details.method.toLowerCase() == 'post') {
        console.log('fetched:', details, 'Mehtod:', details.method, 'Status:', details.statusCode);
        try {
          let conversationId = uuidPattern.test(details?.url.split('/').pop()) ? (details.url) : (init?.headers?.Referer);
          conversationId = conversationId.split('/').pop();
          console.log({conversationId});
          init.method = "GET";
          if (conversationId && uuidPattern.test(conversationId)) {
            console.log({conversationId});
            let conversationUrl = `${CONVERSATION_API}/${conversationId}`;
            let data = await fetchWithRetry(conversationUrl, init);
            console.log({ globalChatData });
            // console.log(localChatData);
            globalChatData[conversationId] = data;
            console.log({ globalChatData });
            if(!globalConversationItemsMappings[conversationId]) globalConversationItemsMappings[conversationId] = {id: conversationId, title: data.title};
            console.log(globalConversationItemsMappings);
            await new Promise((resolve, reject) => {
              // Example implementation using dummy data
              chrome.runtime.sendMessage({ action: 'chatData', success: true, chatData: globalChatData, globalConversationItemsMappings: globalConversationItemsMappings }, (result) => {
                if (result) {
                  resolve(result);
                } else {
                  reject(result)
                }
                return true; // Required to use sendResponse asynchronously.
              });
            });
          }

        } catch (error) {
          console.error('Error fetching:', details.url, 'Error:', error);
        }



      } else {
        console.log('fetching:', details.url, 'Mehtod:', details.method, 'Status:', details.statusCode);
        requestInProgress = false;

      }
    })();
  },
  { urls: ['*://*.openai.com/backend-api/conversation*'], types: ['xmlhttprequest'] }
);

async function fetchWithRetry(url, init, retries = 1, backoff = 500) {
  const retryAttempt = async () => {
    try {
      console.log(url);
      console.log(init);

      const response = await fetch(url, init);

      if (response.ok) {
        console.log('Request URL:', url, ' response:', response);

        if (response.headers.get('Content-Type') === 'text/event-stream') {
          // Handle the event stream response here
          const reader = response.body.getReader();
          // Process the event stream using reader (e.g., read(), cancel(), etc.)
          // Return the result or process as required
          return true;
        } else {
          const data = await response.json();
          return data;
        }
      }
    } catch (error) {
      console.error('Error fetching:', url, ' error:', error, ' attempt:', retries - 1 + 1);
      if (retries > 0) {
        await new Promise((resolve) => setTimeout(resolve, backoff));
        retries--;
        backoff *= 2;
        return await retryAttempt();
      } else {
        throw error;
      }
    }
  };

  return await retryAttempt();
}

async function switchModel(model, conversationId) {
  try {
    let modelInit = Object.assign({}, JSON.parse(JSON.stringify(init)));
    console.log({ modelInit });
    console.log({ globalChatData });

    modelInit.method = 'POST';
    modelInit.body = JSON.stringify({
      action: 'next',
      messages: [
        {
          id: uuidv4(),
          author: {
            role: 'user',
          },
          content: {
            content_type: 'text',
            parts: [
              '',
            ],
          },
        },
      ],
      conversation_id: conversationId,
      parent_message_id: globalChatData[conversationId].mapping[globalChatData[conversationId].current_node].id,
      model: model,
      timezone_offset_min: new Date().getTimezoneOffset(),
    });
    console.log({ modelInit });
    console.log({ init });

    const data = await fetchWithRetry(CONVERSATION_API, modelInit);
    console.log({ data });

    if (data) {
      console.log({ data });
      return { success: true, response: data };
    } else {
      console.error('Error fetching:', CONVERSATION_API);
    }
  } catch (error) {
    console.error('Error fetching:', CONVERSATION_API, 'Error:', error);
    throw (error);
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log({ request });

  if (request.action == 'switch_model') {
    switchModel(request.newModel, request.conversationId)
      .then((result) => {
        sendResponse({ result, success: true });
      })
      .catch((error) => {
        console.error(error);
        sendResponse({ success: false, error });
      });

    // This indicates the response will be sent asynchronously.
    return true;
  }
});

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
  console.log({ request });
  if (request.action == 'generate_prompt') {
    // Wrap the event listener logic in a Promise
    const generatePromptPromise = new Promise(async (resolve, reject) => {
      try {
        // Randomly select a prompt template and populate it with title, description, and keywords
        const selectedTemplate = CONFIG.PROMPT_TEMPLATES[Math.floor(Math.random() * CONFIG.PROMPT_TEMPLATES.length)].prompt;
        const populatedTemplate = selectedTemplate
          .replace('{title}', request.title)
          .replace('{description}', request.description)
          .replace('{keywords}', request.keywords.join(', '));

        // Replace 'prompt' variable assignment with the populated template
        let prompt = '';
        if (request.role) prompt = `You are a ${request.role}.`
        prompt = prompt + `Generate a detailed prompt for:${populatedTemplate}\n\nGenerated prompt:`;
        const storedApiKey = await getStoredApiKey();

        const response = await fetch(`${CONFIG.OPENAI_API}/engines/text-davinci-003/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${storedApiKey}`
          },
          body: JSON.stringify({
            prompt,
            max_tokens: 50,
            n: 1,
            stop: null,
            temperature: 0.7,
          })
        });

        if (response.ok) {
          const data = await response.json();
          console.log({ data });
          if (data.choices && data.choices.length > 0) {
            const prompt = data.choices[0].text.trim();
            resolve({ success: true, response: prompt }); // Resolve the Promise with the prompt
          } else {
            console.error('Error generating prompt');
            reject({ success: false, error: new Error('No prompt generated') });
          }
        } else {
          console.error('failed to generate prompt');
          reject({ success: false, error: new Error('Error generating prompt') });
        }

      } catch (error) {
        console.error(error);
        reject({ success: false, error });
      }
    });

    // Call sendResponse with the resolved Promise value
    generatePromptPromise.then(result => sendResponse(result)).catch(error => sendResponse(error));
    return true; // Required to use sendResponse asynchronously
  }
});

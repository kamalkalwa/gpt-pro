var globalExtractedChatJson, globalExtractedChatLinear, globalConversationItemsMappings;

class ChatGptLinear {

  async renderChats(chats) {
    console.log({chats});
    const chatContainer = document.getElementById('chat-container-linear');
    const noChatsMessage = document.getElementById('no-chats-message-linear');
    if (noChatsMessage) {
      if (Object.keys(chats).length === 0) {
        noChatsMessage.style.display = 'block';
        chatContainer.innerHTML = '';
        return;
      }
      noChatsMessage.style.display = 'none';
    }
    chatContainer.innerHTML = '';
  
    Object.keys(chats).forEach((conversationId) => {
      const conversationContainer = document.createElement('div');
      conversationContainer.classList.add('conversation-container');
      chatContainer.appendChild(conversationContainer);
  
      // Add conversation title
      const conversationTitle = document.createElement('h3');
      conversationTitle.textContent = (globalConversationItemsMappings[conversationId] || globalExtractedChatLinear[conversationId] || {}).title;
      conversationTitle.classList.add('conversation-title');
      conversationContainer.appendChild(conversationTitle);

      // Add "open in chat" button
      const openInChatButton = document.createElement('button');
      openInChatButton.textContent = 'Open in chat';
      openInChatButton.classList.add('open-in-chat-button');
      conversationTitle.appendChild(openInChatButton);

      openInChatButton.addEventListener('click', () => {
        const targetUrl = `https://chat.openai.com/c/${conversationId}`;
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const tab = tabs[0];
          chrome.tabs.update(tab.id, { url: targetUrl });
        });
      });
      
      const conversationChats = chats[conversationId];
      conversationChats.forEach((parent) => {
        if (parent.title && parent.title !== "") {
          const nodeElement = document.createElement('div');
          nodeElement.classList.add('chat-linear');
          const titleElement = document.createElement('div');
          titleElement.classList.add('chat-title');
          const titleText = document.createElement('span');
          titleText.classList.add('title-text');
          titleText.textContent = parent.title;
  
          // Truncate text to a maximum of 6 words
          const truncatedText = parent.title.split(' ').slice(0, 6).join(' ') + (parent.title.split(' ').length > 6 ? '...' : '');
  
          // Add the truncated text
          const truncatedTextElement = document.createElement('span');
          truncatedTextElement.classList.add('truncated-text');
          truncatedTextElement.textContent = truncatedText;
          titleElement.appendChild(truncatedTextElement);
  
          // Append full content, copy icon, and show more icon in the correct order
          titleElement.appendChild(titleText);
  
          // Add the copy icon
          const copyIcon = document.createElement('span');
          copyIcon.classList.add('material-icons');
          copyIcon.classList.add('copy-icon');
          copyIcon.innerHTML = 'content_copy';
          titleElement.appendChild(copyIcon);

          // Add the show more icon
          const showMoreIcon = document.createElement('span');
          showMoreIcon.classList.add('material-icons');
          showMoreIcon.classList.add('show-more-icon');
          showMoreIcon.innerHTML = 'visibility';
          titleElement.appendChild(showMoreIcon);
  
          conversationContainer.appendChild(nodeElement);
  
          // Copy content on click
          copyIcon.addEventListener('click', () => {
            const textToCopy = titleText.textContent;
            navigator.clipboard.writeText(textToCopy).then(() => {
              console.log('Text copied:', textToCopy);
            }, (err) => {
              console.error('Could not copy text:', err);
            });
          });
  
          // Show/hide content on click
          let isContentVisible = false;
          showMoreIcon.addEventListener('click', () => {
            if (!isContentVisible) {
              truncatedTextElement.style.display = 'none';
              titleText.style.display = 'inline';
              showMoreIcon.innerHTML = 'visibility_off';
            } else {
              truncatedTextElement.style.display = 'inline';
              titleText.style.display = 'none';
              showMoreIcon.innerHTML = 'visibility';
            }
            isContentVisible = !isContentVisible;
          });

          // Initially hide the full content
          titleText.style.display = 'none';
  
          nodeElement.appendChild(titleElement);
        }
      });
  
      // Add a slight indentation for each conversation
      conversationContainer.style.marginLeft = '10px';
    });
  }
  
  searchChats(searchQuery, chatData) {
    const chatNodes = document.querySelectorAll('#chat-container-linear .conversation-container');
  
    chatNodes.forEach((conversationContainer) => {
      const chatTitleElements = conversationContainer.querySelectorAll('.chat-linear');
      let conversationMatch = false;
  
      chatTitleElements.forEach((node) => {
        // Remove the old highlight
        const marks = node.querySelectorAll('mark');
        marks.forEach((mark) => {
          const textNode = document.createTextNode(mark.textContent);
          mark.replaceWith(textNode);
        });
  
        const titleTextElement = node.querySelector('.title-text');
        const nodeText = titleTextElement.textContent.toLowerCase();
        const indexOfQuery = nodeText.indexOf(searchQuery);
  
        if (searchQuery === '' || indexOfQuery !== -1) {
          node.style.display = 'block';
  
          // Highlight matching text
          const originalText = titleTextElement.innerHTML;
          const highlightedText = `<mark class="bg-yellow">${searchQuery}</mark>`;
          titleTextElement.innerHTML = originalText.replace(new RegExp(searchQuery, 'gi'), highlightedText);
          // console.log({ node });
  
          conversationMatch = true;
        } else {
          node.style.display = 'none';
        }
      });
  
      if (conversationMatch) {
        conversationContainer.style.display = 'block';
      } else {
        conversationContainer.style.display = 'none';
      }
    });
  }
  
  findValidChildren(obj) {
    if (!obj.hasOwnProperty("children")) { return []; }
    const validChildren = obj.children.filter( (child) => child.hasOwnProperty("title") && child.title !== "" );
    if (validChildren.length > 0) { return validChildren; }
    return obj.children.reduce((acc, child) => { return acc.concat(this.findValidChildren(child)); }, []);

  }

  filteredEmptyTitles(chatData) {
    let newArray = [];
    chatData.forEach((element) => { if (element.hasOwnProperty("title") && (element.title).length > 0) { newArray.push(element); } });
    return newArray;
  }


  async extractChats(chatData) {
    console.log({ chatData });
    const extractedChats = {};

    for (const conversationId of Object.keys(chatData)) {
      const conversationData = chatData[conversationId];
      const titles = [];
      const mappings = conversationData.mapping;
      let currentNodeId = conversationData.current_node;
      let rootNodeId;
      Object.values(mappings).forEach(node => { if (!node.parent) rootNodeId = node.id; });
      const traverseNode = (nodeId) => {
        if (!nodeId) return;
        const node = mappings[nodeId];
        if (!node) return;
        const title = node.message ? node.message.content.parts.join(' ') : '';
        titles.unshift({ title });
        if (node.parent) { traverseNode(node.parent); }
      }
      traverseNode(currentNodeId);
      extractedChats[conversationId] = titles;
    }

    return extractedChats;
  }
}

let chatGPTUILinear = new ChatGptLinear();

async function fetchChatsFromBackground(chatData) {
  try {
    console.log({chatData});

    globalExtractedChatLinear = await chatGPTUILinear.extractChats(chatData);
    console.log({globalExtractedChatLinear});
    await chatGPTUILinear.renderChats(globalExtractedChatLinear);

  } catch (error) {
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    console.log({request});
    if (request.action == 'chatData' && request.success === true) {
      // globalChatData = request.chatData;
      globalConversationItemsMappings = request.globalConversationItemsMappings;
      saveDataToStorage({ chatData: request.chatData, globalConversationItemsMappings: globalConversationItemsMappings });
      await fetchChatsFromBackground(request.chatData)
      return true; // Required to use sendResponse asynchronously.
    }
  })();
});

function saveDataToStorage(data) {
  console.log(data);
  chrome.storage.local.set({ extractedData: data }, () => {
    console.log('Data saved to storage');
  });
}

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
    globalConversationItemsMappings = data.globalConversationItemsMappings;
    await fetchChatsFromBackground(data.chatData);
  }
});

const searchInputLinear = document.getElementById('search-input-linear');
searchInputLinear.addEventListener('input', async (event) => {
  const query = event.target.value.toLowerCase().trim();
  console.log({query});
  chatGPTUILinear.searchChats(query, globalExtractedChatLinear);
});

const tabButtons = document.querySelectorAll('.tab-button');
const tabContentItems = document.querySelectorAll('.tab-content-item');

tabButtons.forEach((tabButton) => {
  console.log(tabButton);
  console.log(tabButtons);
  tabButton.addEventListener('click', () => {
    // Remove the active class from all tab buttons and content items
    tabButtons.forEach((button) => button.classList.remove('active'));
    tabContentItems.forEach((item) => item.classList.remove('active'));

    // Add the active class to the clicked tab button and its corresponding content item
    tabButton.classList.add('active');
    const tabId = tabButton.getAttribute('data-target');
    document.getElementById(tabId).classList.add('active');
  });
});

function showToast(message, success) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  if (success) toast.style.backgroundColor = '#49C55D';
  else toast.style.backgroundColor = '#f44336';
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 500);
  }, 3000);
}


const generatePromptButton = document.getElementById('generate-prompt');

generatePromptButton.addEventListener('click', async () => {
  const title = document.getElementById('title').value;
  const description = document.getElementById('description').value;
  const role = document.getElementById('role').value;
  // Collect the keywords from the .keywords-input div
  const keywordElements = document.querySelectorAll('.keywords-input span');
  const keywords = Array.from(keywordElements).map(el => el.textContent);
  if (generatePromptButton.disabled) {
    showToast('Add an API key in settings to generate prompt', false);
    return;
  }
  if (!title || !description) {
    showToast('Please enter both the title and description.', false);
    return;
  }
  // Generate the prompt using your chosen API
  const prompt = await generatePrompt({title, description, role, keywords});
  // Display the current prompt
  const currentPrompt = document.querySelector('.current-prompt');
  currentPrompt.textContent = prompt;
  // Add the prompt to the previous prompts history
  const previousPromptsContainer = document.querySelector('.previous-prompts-container');
  const promptElement = document.createElement('div');
  promptElement.textContent = prompt;
  previousPromptsContainer.prepend(promptElement);
});


document.getElementById('search').addEventListener('input', (event) => {
  const searchQuery = event.target.value.toLowerCase();
  const previousPrompts = document.querySelectorAll('.previous-prompts-container > div');
  previousPrompts.forEach((prompt) => {
    if (prompt.textContent.toLowerCase().includes(searchQuery)) {
      prompt.style.display = 'block';
    } else {
      prompt.style.display = 'none';
    }
  });
});

// Replace this with the logic to generate prompts using your chosen API
async function generatePrompt(payload) {
  const prompt = await new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: "generate_prompt", ...payload }, function (result) {
      if (result.success) {
        resolve(result.response);
      } else {
        showToast(result.error.message, false);
        reject(result.error)
      }
      return true; // Required to use sendResponse asynchronously.
    });
  });
  return prompt;
}

const keywordInput = document.getElementById('keyword-input');
const keywordsInputDiv = document.querySelector('#keywords-container');

keywordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    // Add keyword to the list
    const keyword = e.target.value.trim();
    if (keyword.length > 0) {
      const keywordDiv = document.createElement('div');
      keywordDiv.className = 'keyword-container';

      const keywordSpan = document.createElement('span');
      keywordSpan.textContent = keyword;
      keywordDiv.appendChild(keywordSpan);

      const closeIcon = document.createElement('button');
      closeIcon.innerHTML = '<svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 16" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3l10 10M3 13l10-10"/></svg>';
      closeIcon.className = 'close-icon';
      closeIcon.type = 'button';

      closeIcon.addEventListener('click', () => {
        keywordDiv.remove(); // Remove keyword on click
      });
      keywordDiv.appendChild(closeIcon);
      keywordsInputDiv.appendChild(keywordDiv);
    }
    // Clear the input
    e.target.value = '';
  }
});

function saveData(key, value) {
  chrome.storage.local.set({ [key]: value }, () => {
    console.log(`Data saved for key: ${key}`);
  });
}

function loadData(key, callback) {
  chrome.storage.local.get([key], (result) => {
    console.log(`Data loaded for key: ${key}`, result[key]);
    callback(result[key]);
  });
}

function getConversationId() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      const currentUrl = tabs[0].url;
      const parsedUrl = new URL(currentUrl);
      const pathSegments = parsedUrl.pathname.split('/');
      console.log({ currentUrl }, { parsedUrl });
      let conversationId;
      if (pathSegments.length >= 3 ) {
        conversationId = pathSegments[pathSegments.length -1];
      }
      if (conversationId) {
        console.log('Conversation ID:', conversationId);
        resolve(conversationId);
      } else {
        console.log('Conversation ID not found in the URL');
        resolve(null);
      }
    });
  });
}




document.addEventListener('DOMContentLoaded', async () => {
  
  // Get stored API key
  const storedApiKey = await getStoredApiKey();
  if (storedApiKey) {
    displayApiKey(storedApiKey);
    showDeleteButton();
    hideAddButton();
  } else {
    hideDeleteButton();
  }
    updateGeneratePrompt(storedApiKey);

});


const addApiKeyButton = document.getElementById('add-api-key');
addApiKeyButton.addEventListener('click', async () => {
  const apiKeyInput = document.getElementById('api-key-input');
  const apiKey = apiKeyInput.value.trim();

  if (!apiKey) {
    showToast('Please enter an API key', false);
    return;
  }

  await chrome.storage.local.set({ apiKey: apiKey });
  displayApiKey(apiKey);
  showToast('API key added', true);
  hideAddButton();
  showDeleteButton();
    updateGeneratePrompt(apiKey);
});

const deleteApiKeyButton = document.getElementById('delete-api-key');
deleteApiKeyButton.addEventListener('click', async () => {
  await chrome.storage.local.remove('apiKey');
  const apiKeyInput = document.getElementById('api-key-input');
  apiKeyInput.value = '';
  apiKeyInput.readOnly = false;
  showToast('API key deleted', true);
  showAddButton();
  hideDeleteButton();
    updateGeneratePrompt(null);
});

function displayApiKey(apiKey) {
  const maskedApiKey = apiKey.slice(0, 4) + '-' + apiKey.slice(4, 8) + '-xxx';
  const apiKeyInput = document.getElementById('api-key-input');
  apiKeyInput.value = maskedApiKey;
  apiKeyInput.readOnly = true;
}

function getStoredApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.get('apiKey', (result) => {
      resolve(result.apiKey || null);
    });
  });
}

function hideAddButton() {
  document.getElementById('add-api-key').classList.add('hidden');
}

function showAddButton() {
  document.getElementById('add-api-key').classList.remove('hidden');
}

function hideDeleteButton() {
  document.getElementById('delete-api-key').classList.add('hidden');
}

function showDeleteButton() {
  document.getElementById('delete-api-key').classList.remove('hidden');
}

// Function to create and show tooltip
function createTooltip(element, message) {
  const tooltip = document.createElement('span');
  tooltip.classList.add('tooltip-generate-prompt');
  tooltip.textContent = message;
  tooltip.style.visibility = 'hidden';
  tooltip.style.backgroundColor = 'white';
  tooltip.style.color = 'black';
  tooltip.style.padding = '5px';
  tooltip.style.borderRadius = '3px';
  tooltip.style.fontSize = '12px';
  tooltip.style.bottom = '100%';
  tooltip.style.left = '50%';
  tooltip.style.transform = 'translateX(-50%)';
  tooltip.style.marginBottom = '5px';
  tooltip.style.textAlign = 'center';
  element.style.position = 'relative';
  element.appendChild(tooltip);
  return tooltip;
}

function updateGeneratePrompt(apiKey) {
  const generatePromptButton = document.getElementById('generate-prompt');
  const infoIcon = document.getElementById('info-icon');
  let tooltip = infoIcon.querySelector('.tooltip-generate-prompt');
  if (!apiKey) {
    generatePromptButton.disabled = true;
    generatePromptButton.classList.add('bg-gray-500');
    generatePromptButton.classList.remove('bg-blue-500');
    if (!tooltip) {
      tooltip = createTooltip(infoIcon, 'ADD API KEY TO ENABLE');
    }
    infoIcon.style.visibility = 'visible';
    infoIcon.addEventListener('mouseover', () => {
      if (generatePromptButton.disabled) {
        tooltip.style.visibility = 'visible';
      }
    });

    infoIcon.addEventListener('mouseout', () => {
      tooltip.style.visibility = 'hidden';
    });
  } else {
    generatePromptButton.disabled = false;
    generatePromptButton.classList.remove('bg-gray-500');
    generatePromptButton.classList.add('bg-blue-500');
    infoIcon.style.visibility = 'hidden';
    if (tooltip) {
      tooltip.style.visibility = 'hidden';
    }
  }
}

// GPT Switch functionality
const gptSwitchCheckbox = document.getElementById('gpt-switch-checkbox');
gptSwitchCheckbox.addEventListener('change', async () => {
  const currentModel = gptSwitchCheckbox.value;
  const newModel = currentModel === 'text-davinci-002-render-sha' ? 'gpt-4' : 'text-davinci-002-render-sha';
  gptSwitchCheckbox.textContent = `Switch to ${newModel}`;
  let conversationId = await getConversationId();
  try {
    const result = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: "switch_model", newModel: newModel, conversationId: conversationId }, (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(response);
        }
      });
    });
    if (result.success) {
      gptSwitchCheckbox.value = newModel;
      showToast(`Switched to ${newModel}`, true);
    } else {
      gptSwitchCheckbox.checked = !gptSwitchCheckbox.checked;
      showToast('Failed to switch', false);
    }
  } catch (error) {
    console.error(error);
    gptSwitchCheckbox.checked = !gptSwitchCheckbox.checked;
    showToast('Failed to switch', false);
  }
});

const darkModeCheckbox = document.getElementById("dark-mode-checkbox");
const body = document.querySelector("body");

darkModeCheckbox.addEventListener("change", () => {
  body.classList.toggle("dark-theme");
});
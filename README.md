# GPT PRO

A Chrome extension I built in 2023 for people who use ChatGPT every day. It was offered as a $49 lifetime license from the Visgen AI site.

| Chat history search | Prompt generator |
|---|---|
| ![Chat history tab: search box and a saved conversation with Open in chat](screenshots/chat-history.png) | ![Prompt generator tab: title, description, role and keyword fields](screenshots/prompt-generator.png) |

## What it does

- **Chat history search.** ChatGPT's sidebar only showed titles back then, and finding an old answer meant scrolling and guessing. GPT PRO watches the `backend-api/conversation` requests ChatGPT already makes, re-fetches each conversation with the same headers, and keeps a copy in `chrome.storage.local`. The popup searches across the saved chats, highlights the matches and opens the conversation in ChatGPT. The saved history never leaves the browser.
- **Prompt generator.** Give it a title, a description, an optional assistant role and some keywords, and it fills a random template from `config.js` and has `text-davinci-003` write the prompt, using your own OpenAI key. Past prompts are saved and searchable.
- **Switch the current chat to GPT-4**, and a dark mode.

## Code

- `background.js`: service worker that captures conversations (with retry) and handles the model switch
- `popup.html`, `popup.js`: the three tabs (Chat History, Prompt Generator, Settings)
- `config.js`: prompt templates
- Tailwind for the popup styles: `npm install && npm run build:css`

To load it: `chrome://extensions` → Developer mode → Load unpacked → this folder.

## Status

Not maintained. It was written against `chat.openai.com` and `text-davinci-003` as they were in 2023. ChatGPT has since moved to chatgpt.com, and OpenAI retired that model in January 2024, so it won't work as-is today.

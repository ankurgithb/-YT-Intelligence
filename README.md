# YT Video Summarizer – Chrome Extension + Local Backend

```
yt-summarizer/
├── backend/      <- your RAG code wrapped in a small local API
│   ├── rag.py
│   ├── server.py
│   ├── requirements.txt
│   └── .env.example
└── extension/    <- the Chrome extension (load this folder in Chrome)
    ├── manifest.json
    ├── popup.html
    ├── popup.css
    └── popup.js
```

Why a backend? Your RAG code is Python (LangChain + FAISS), and a Chrome extension
runs JavaScript. The extension sends the video URL to a server running on YOUR
computer, which runs the RAG and returns the summary. Your Gemini key stays on
your machine and is never put inside the extension.

## Step 1 – Start the backend

1. Open a terminal in the `backend` folder.
2. (Recommended) create a virtual environment:
   - Windows: `python -m venv venv` then `venv\Scripts\activate`
   - Mac/Linux: `python3 -m venv venv` then `source venv/bin/activate`
3. Install packages: `pip install -r requirements.txt`
4. Copy `.env.example` to a new file named `.env`.
5. In `.env` set:
   - `GOOGLE_API_KEY` = your Gemini key
   - `API_TOKEN` = a random secret. Generate one with:
     `python -c "import secrets; print(secrets.token_urlsafe(32))"`
   - leave `EXTENSION_ID` empty for now
6. Run: `python server.py` (leave this window open).
   It listens on `http://127.0.0.1:8000` only.

## Step 2 – Load the extension in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Turn on **Developer mode** (top-right switch).
3. Click **Load unpacked** and select the `extension` folder.
4. The extension appears with an **ID** (long string of letters). Copy it.
5. Pin it: puzzle-piece icon in the toolbar -> pin "YT Video Summarizer".

## Step 3 – Connect the two (one time)

1. Open `backend/.env`, set `EXTENSION_ID=` to the ID you copied.
2. Stop the server (Ctrl+C) and start it again: `python server.py`
3. Click the extension icon -> **Settings** -> paste your `API_TOKEN` -> **Save**.

## Step 4 – Use it

1. Open any YouTube video (`youtube.com/watch?v=...`) that has English captions.
2. Click the extension icon -> **Summarize this video**.
3. Or type a question and press **Ask**.

The first request for a video is slower (transcript + embeddings); follow-up
questions on the same video are faster because the index is cached.

## Troubleshooting

- "Cannot reach the backend": the server is not running; start `python server.py`.
- "Invalid token": the token in Settings must exactly match `API_TOKEN` in `.env`.
- CORS / blocked request: check `EXTENSION_ID` in `.env` and restart the server.
- "No captions": the video has no English transcript; try another video.
- After editing extension files, click the refresh icon on its card in `chrome://extensions`.

## Security notes

- Server binds to 127.0.0.1, so other devices on your network cannot reach it.
- Every request needs your secret token; CORS only allows your extension's origin.
- API key lives only in `backend/.env` (listed in .gitignore). Don't share that file.
- Input is validated: only YouTube URLs, length limits, 10 requests/minute limit.
- Transcript text is treated as untrusted in the prompt (guards against prompt injection).
- Extension asks only for `activeTab` and `storage`, plus access to 127.0.0.1:8000.
- Output is rendered with `textContent`, so model output can never inject HTML/JS.
- Error messages to the popup never include stack traces or keys.
- The token is stored in `chrome.storage.local`, which is fine for a personal tool.

# 🤖 Local AI Chatbot — Powered by Ollama

A clean, ChatGPT-style chat web app that talks to a **large language model running entirely on your own machine** through [Ollama](https://ollama.com). No API keys, no cloud bills, no data leaving your laptop — just a React frontend and a local `llama3.2` model.

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-llama3.2-black?logo=ollama&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

## ✨ Features

- **Streaming replies** — answers appear token by token, like ChatGPT, using Ollama's streaming `/api/chat` endpoint
- **Model selector** — automatically lists every model installed in Ollama (`llama3.2` by default); switch models mid-conversation
- **Typing indicator** — animated dots while the model is generating
- **Markdown rendering** — bold, italic, inline code, code blocks, headings and bullet lists (HTML-escaped first, so model output is safe)
- **Connection status** — a live green/red dot shows whether Ollama is reachable, with a friendly setup banner and retry button when it is not
- **Stop generation** — cancel a long reply mid-stream
- **Clear chat**, suggestion prompts, Enter-to-send, auto-scroll, responsive dark UI

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Plain CSS (dark theme, responsive) |
| LLM runtime | Ollama (local inference server) |
| Model | Meta Llama 3.2 (3B) — swappable with any Ollama model |
| API | Ollama REST API (`/api/chat`, `/api/tags`) with NDJSON streaming |

## 🚀 How to Run

### 1. Install Ollama and pull the model

Download Ollama from [ollama.com](https://ollama.com), then:

```bash
ollama pull llama3.2
ollama serve        # starts the local API on http://localhost:11434
```

> On macOS/Windows the Ollama app usually starts the server automatically — `ollama serve` is only needed if it is not already running.

### 2. Run the frontend

```bash
git clone https://github.com/Mark1508/ai-chatbot-ollama.git
cd ai-chatbot-ollama
npm install
npm run dev
```

Open **http://localhost:5173** and start chatting.

### Configuration (optional)

The Ollama URL defaults to `http://localhost:11434`. To point at a different host/port, copy `.env.example` to `.env` and set:

```bash
VITE_OLLAMA_URL=http://localhost:11434
```

## 🏗 Architecture

```
┌─────────────────────────────┐        HTTP (localhost)       ┌──────────────────────┐
│  React frontend (Vite)      │ ────────────────────────────► │  Ollama server       │
│                             │   POST /api/chat (streaming)  │  :11434              │
│  • Chat UI + state          │ ◄──────────────────────────── │                      │
│  • Token-by-token rendering │   NDJSON stream of tokens     │  llama3.2 (3B) model │
│  • Model selector           │   GET /api/tags (model list)  │  runs on your CPU/GPU│
└─────────────────────────────┘                               └──────────────────────┘
```

**How a message flows:**

1. The user types a message and hits Send. The full conversation history (`[{role, content}, …]`) is sent to `POST /api/chat` — this is what gives the model memory of the conversation.
2. Ollama runs inference locally and streams the reply back as **newline-delimited JSON** — one small JSON object per token chunk.
3. The frontend reads the stream with the Fetch API's `ReadableStream` reader, parses each line, and appends tokens to the assistant's bubble in real time.
4. On load, the app calls `GET /api/tags` to check the server is alive and to populate the model dropdown with whatever models are installed.

**Key design choices:**

- **No backend of my own** — the browser talks directly to Ollama's REST API, keeping the project simple and fully local/private.
- **Streaming over waiting** — token streaming makes a small local model *feel* fast, because the user sees text immediately instead of staring at a spinner.
- **Safe markdown** — model output is HTML-escaped before a small set of markdown rules (bold, code, lists) is applied, so the model can never inject markup into the page.
- **Graceful failure** — if Ollama is not running, the UI explains exactly what to install/run instead of failing silently.

## 📁 Project Structure

```
ai-chatbot-ollama/
├── index.html            # Entry HTML
├── package.json
├── vite.config.js
├── .env.example          # Optional Ollama URL override
└── src/
    ├── main.jsx          # React entry point
    ├── App.jsx           # Chat UI, state, send/stop/clear logic
    ├── ollama.js         # Ollama API client (models + streaming chat)
    ├── markdown.js       # Safe mini markdown renderer
    └── styles.css        # Dark theme styling
```

## 📸 Screenshots

<!-- Add screenshots here after running the app:
![Chat screen](docs/screenshot-chat.png)
![Streaming reply](docs/screenshot-streaming.png)
-->

_Screenshots coming soon — run the app locally to see it in action._

## 🔮 Future Improvements

- [ ] Chat history saved in `localStorage` with multiple conversations
- [ ] System-prompt presets (e.g. "coding assistant", "Hindi tutor")
- [ ] Temperature / context-length controls
- [ ] Copy-to-clipboard and regenerate buttons per message
- [ ] RAG mode: chat with your own PDFs using embeddings (next project!)
- [ ] Voice input with the Web Speech API

## 👤 Author

**Prashant Praveen** — AI/LLM Analyst building in public.
GitHub: [@Mark1508](https://github.com/Mark1508)

## 📄 License

MIT — free to use and modify.

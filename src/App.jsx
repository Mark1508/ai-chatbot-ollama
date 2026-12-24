import { useEffect, useRef, useState } from 'react';
import { fetchModels, streamChat, OLLAMA_URL } from './ollama.js';
import { renderMarkdown } from './markdown.js';

const DEFAULT_MODEL = 'llama3.2';
const SUGGESTIONS = [
  'Explain RAG in simple words',
  'Write a haiku about monsoon in Delhi',
  'What is the difference between AI and ML?',
  'Give me 3 tips to learn Python faster',
];

export default function App() {
  const [messages, setMessages] = useState([]); // {role, content}
  const [input, setInput] = useState('');
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [models, setModels] = useState([DEFAULT_MODEL]);
  const [status, setStatus] = useState('checking'); // checking | online | offline
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);
  const abortRef = useRef(null);

  // On load: check if Ollama is running and list installed models.
  useEffect(() => {
    checkOllama();
  }, []);

  async function checkOllama() {
    setStatus('checking');
    try {
      const list = await fetchModels();
      setStatus('online');
      if (list.length) {
        setModels(list);
        if (!list.includes(model)) setModel(list[0]);
      }
    } catch {
      setStatus('offline');
    }
  }

  // Auto-scroll to the newest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || isTyping) return;

    const history = [...messages, { role: 'user', content }];
    setMessages(history);
    setInput('');
    setError('');
    setIsTyping(true);

    // Placeholder assistant bubble that fills up as tokens stream in.
    setMessages([...history, { role: 'assistant', content: '' }]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChat({
        model,
        messages: history,
        signal: controller.signal,
        onToken: (piece) => {
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = {
              role: 'assistant',
              content: next[next.length - 1].content + piece,
            };
            return next;
          });
        },
      });
      setStatus('online');
    } catch (err) {
      if (err.name === 'AbortError') {
        setError('Generation stopped.');
      } else {
        setStatus('offline');
        setError(
          `Could not reach Ollama at ${OLLAMA_URL}. ` +
            'Make sure Ollama is installed and running, then try again.'
        );
        // Remove the empty assistant bubble on failure.
        setMessages(history);
      }
    } finally {
      setIsTyping(false);
      abortRef.current = null;
    }
  }

  function clearChat() {
    abortRef.current?.abort();
    setMessages([]);
    setError('');
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">🤖</div>
          <div>
            <h1>Local AI Chatbot</h1>
            <p className="subtitle">Powered by Ollama — runs 100% on your machine</p>
          </div>
        </div>
        <div className="header-right">
          <span className={`status-dot ${status}`} title={status} />
          <select
            className="model-select"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            aria-label="Select model"
          >
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <button className="ghost-btn" onClick={clearChat} disabled={!messages.length}>
            Clear chat
          </button>
        </div>
      </header>

      {status === 'offline' && (
        <div className="offline-banner">
          <strong>Ollama is not running.</strong> Install it from{' '}
          <a href="https://ollama.com" target="_blank" rel="noreferrer">
            ollama.com
          </a>
          , then run <code>ollama pull llama3.2</code> and <code>ollama serve</code> in
          your terminal.
          <button className="ghost-btn small" onClick={checkOllama}>
            Retry connection
          </button>
        </div>
      )}

      <main className="chat-area">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-logo">💬</div>
            <h2>Ask me anything</h2>
            <p>
              This chatbot talks to the <strong>{model}</strong> model running locally
              through Ollama. No API key, no cloud, no cost.
            </p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="suggestion" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`row ${msg.role}`}>
            <div className="avatar">{msg.role === 'user' ? '🧑' : '🤖'}</div>
            <div className={`bubble ${msg.role}`}>
              {msg.content ? (
                <div
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                />
              ) : (
                <span className="typing">
                  <span />
                  <span />
                  <span />
                </span>
              )}
            </div>
          </div>
        ))}

        {isTyping && messages[messages.length - 1]?.content && (
          <div className="row assistant">
            <div className="avatar">🤖</div>
            <div className="bubble assistant typing-bubble">
              <span className="typing">
                <span />
                <span />
                <span />
              </span>
            </div>
          </div>
        )}

        {error && <div className="error-box">{error}</div>}
        <div ref={bottomRef} />
      </main>

      <footer className="composer">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type your message… (Enter to send, Shift+Enter for new line)"
          rows={1}
        />
        {isTyping ? (
          <button className="send-btn stop" onClick={() => abortRef.current?.abort()}>
            Stop
          </button>
        ) : (
          <button className="send-btn" onClick={() => send()} disabled={!input.trim()}>
            Send
          </button>
        )}
      </footer>
    </div>
  );
}

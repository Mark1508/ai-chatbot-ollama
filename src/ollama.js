// Talks to the local Ollama server.
// Ollama exposes a REST API on http://localhost:11434 by default.
// Override with VITE_OLLAMA_URL in a .env file if needed.

export const OLLAMA_URL =
  import.meta.env.VITE_OLLAMA_URL || 'http://localhost:11434';

// Check whether Ollama is running and return the list of installed models.
export async function fetchModels() {
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  if (!res.ok) throw new Error(`Ollama responded with ${res.status}`);
  const data = await res.json();
  return (data.models || []).map((m) => m.name);
}

// Send the conversation to Ollama and stream the reply token by token.
// messages: [{ role: 'user' | 'assistant' | 'system', content: string }]
// onToken: called with each new piece of text as it arrives.
export async function streamChat({ model, messages, onToken, signal }) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true }),
    signal,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Ollama error ${res.status}: ${text || res.statusText}`);
  }

  // Ollama streams newline-delimited JSON: one JSON object per line.
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop(); // keep the incomplete last line for next chunk

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const json = JSON.parse(line);
        const piece = json.message?.content || '';
        if (piece) {
          full += piece;
          onToken(piece);
        }
      } catch {
        // Ignore partial/invalid lines — the next chunk completes them.
      }
    }
  }
  return full;
}

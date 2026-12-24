// Tiny, safe markdown-ish renderer for chat messages.
// Supports: **bold**, *italic*, `inline code`, ```code blocks```,
// # headings, - bullet lists, and line breaks.
// Everything is HTML-escaped first, so model output can never inject markup.

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderMarkdown(text) {
  let html = escapeHtml(text);

  // Code blocks first (so their content is not touched by other rules).
  html = html.replace(
    /```(\w*)\n([\s\S]*?)```/g,
    (_, lang, code) =>
      `<pre class="code-block"><code>${code.replace(/\n$/, '')}</code></pre>`
  );

  // Inline code
  html = html.replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>');

  // Bold and italic
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  // Headings
  html = html.replace(/^#{1,3}\s+(.+)$/gm, '<strong class="md-heading">$1</strong>');

  // Bullet lists: group consecutive "- item" lines
  html = html.replace(/(^- .+(?:\n- .+)*)/gm, (block) => {
    const items = block
      .split('\n')
      .map((line) => `<li>${line.replace(/^- /, '')}</li>`)
      .join('');
    return `<ul class="md-list">${items}</ul>`;
  });

  // Line breaks (outside pre blocks this is fine for chat display)
  html = html.replace(/\n/g, '<br />');
  // Clean up breaks accidentally added around block elements
  html = html
    .replace(/<br \/><pre/g, '<pre')
    .replace(/<\/pre><br \/>/g, '</pre>')
    .replace(/<br \/><ul/g, '<ul')
    .replace(/<\/ul><br \/>/g, '</ul>');

  return html;
}

// Server-side Groq proxy: the key never reaches the browser.
// shortcut: scripts can forge Origin; add rate limiting or accounts before real traffic.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const origin = req.headers.origin;
  if (origin && origin.replace(/^https?:\/\//, '') !== req.headers.host) return res.status(403).json({ error: 'Forbidden.' });

  const messages = (req.body || {}).messages;
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 40 &&
    messages.every(m => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string') &&
    messages.reduce((n, m) => n + m.content.length, 0) <= 8000;
  if (!valid) return res.status(400).json({ error: 'Invalid request.' });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'API key not configured.' });

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model: 'llama-3.3-70b-versatile', max_tokens: 1000, messages: messages.map(({ role, content }) => ({ role, content })) })
    });
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) return res.status(502).json({ error: 'Generation failed. Try again.' });
    return res.status(200).json({ result: text });
  } catch (err) {
    return res.status(502).json({ error: 'Generation failed. Try again.' });
  }
}

// Server-side Groq proxy: the key never reaches the browser.
// shortcut: scripts can forge Origin; add accounts before real traffic.
// Per-address limit so one caller cannot drain the model quota.
// shortcut: memory of one server instance only; use a shared store or the host firewall before real traffic.
const hits = new Map();
function limited(req) {
  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 86400000);
  if (recent.length >= 30 || recent.filter(t => now - t < 60000).length >= 10) return true;
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return false;
}

// Groq switched the first model off on 2026-08-16. GROQ_MODEL lets you change it again without new code.
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
// gpt-oss thinks first, and thinking counts as output: little of it, and room for the answer.
const LIMITS = { max_completion_tokens: 3000, ...(MODEL.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low', include_reasoning: false } : {}) };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const origin = req.headers.origin;
  if (origin && origin.replace(/^https?:\/\//, '') !== req.headers.host) return res.status(403).json({ error: 'Forbidden.' });

  const messages = (req.body || {}).messages;
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 40 &&
    messages.every(m => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim()) &&
    messages.reduce((n, m) => n + m.content.length, 0) <= 8000;
  if (!valid) return res.status(400).json({ error: 'Invalid request.' });
  if (limited(req)) return res.status(429).json({ error: 'Too many requests. Try again later.' });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'API key not configured.' });

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model: MODEL, ...LIMITS, messages: messages.map(({ role, content }) => ({ role, content })) })
    });
    if (response.status === 429) return res.status(429).json({ error: 'All free answers are used up for now. Please come back later.' });
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (response.ok === false || data?.error || typeof text !== 'string' || !text.trim()) return res.status(502).json({ error: 'Generation failed. Try again.' });
    return res.status(200).json({ result: text });
  } catch (err) {
    return res.status(502).json({ error: 'Generation failed. Try again.' });
  }
}

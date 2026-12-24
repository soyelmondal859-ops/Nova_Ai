module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'GEMINI_API_KEY is not set in Vercel.' });
  try {
    const { messages = [], files = [], agent } = req.body || {};
    const contents = messages.slice(-20).map(m => ({ role: m.me ? 'user' : 'model', parts: [{ text: m.text }] }));
    if (!contents.length) return res.status(400).json({ error: 'Empty message' });
    files.forEach(f => contents[contents.length - 1].parts.push({ inlineData: { mimeType: f.type, data: f.data } }));
    const model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
    const extra = agent ? ' Act as an expert ' + String(agent).slice(0, 20) + ' helper.' : '';
    const system = 'You are Nova, a helpful assistant in Nova AI Studio. Reply in the language the user writes in.' + extra;
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents })
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data.error?.message || 'Gemini error' });
    const reply = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    res.status(200).json({ reply: reply || 'No reply came back. Please try again.' });
  } catch (e) {
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
};

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  console.log('AI_REPORT', String(req.body?.text || '').slice(0, 600));
  res.json({ ok: true });
}

// Serverless AI copilot. API keys stay on the server.
const PLAYBOOK = [
  ['engine', 'Weak engine: brake earlier and hold throttle high near the ground.'],
  ['noise sensor', 'Noisy sensors: avoid sharp corrections; trust trends over single readings.'],
  ['wind drift', 'Wind: cancel horizontal speed before the last 50 m.'],
  ['fuel', 'Low fuel: stop correcting position and prioritise a soft, upright touchdown.'],
];
const hits = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const ip = req.headers['x-forwarded-for'] || 'local', now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 8) return res.status(429).json({ error: 'Too many requests, wait a minute' });
  hits.set(ip, [...recent, now]);

  const { provider, question = '', state = {} } = req.body || {};
  const env = process.env;
  const P = {
    groq: [env.GROQ_API_KEY, env.GROQ_MODEL || 'openai/gpt-oss-120b', 'https://api.groq.com/openai/v1/chat/completions'],
    gemini: [env.GEMINI_API_KEY, env.GEMINI_MODEL || 'gemini-3.8-flash', 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'],
    anthropic: [env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL || 'claude-haiku-5-5', 'https://api.anthropic.com/v1/messages'],
  };
  if (!Object.hasOwn(P, provider)) return res.status(400).json({ error: 'Unknown provider' });
  const [key, model, url] = P[provider];
  const q = String(question).slice(0, 300);
  const text = (q + (state.engine < 1 ? ' engine' : '') + (state.noise ? ' noise' : '') + (state.drift > 3 ? ' wind' : '') + (state.fuel < 2000 ? ' fuel' : '')).toLowerCase();
  const notes = PLAYBOOK.filter(([k]) => k.split(' ').some(w => text.includes(w))).map(n => n[1]);
  if (!key) return res.json({ advice: notes.join(' ') || 'Keep sink rate low and stay upright.', action: 'none', source: 'offline playbook (no key set)' });

  const system = 'You are a flight director for a rocket landing game. Reply with JSON only: {"advice": "under 60 words", "action": "autopilot_on" | "autopilot_off" | "none"}. Notes: ' + notes.join(' ');
  const user = JSON.stringify({ question: q, state }).slice(0, 1200);
  const claude = provider === 'anthropic';
  try {
    const r = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(9000),
      headers: claude
        ? { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }
        : { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify(claude
        ? { model, max_tokens: 1000, system, messages: [{ role: 'user', content: user }] }
        : { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: `${provider} returned ${r.status}` });
    const raw = claude
      ? data.content.filter(c => c.type === 'text').map(c => c.text).join('')
      : data.choices[0].message.content;
    const out = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    const action = ['autopilot_on', 'autopilot_off'].includes(out.action) ? out.action : 'none';
    res.json({ advice: String(out.advice).slice(0, 500), action, source: model });
  } catch {
    res.status(502).json({ error: 'AI provider did not give a usable answer' });
  }
}

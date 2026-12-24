export default function handler(req, res) {
  const e = process.env;
  res.json({ ok: true, providers: { groq: !!e.GROQ_API_KEY, gemini: !!e.GEMINI_API_KEY, claude: !!e.ANTHROPIC_API_KEY } });
}

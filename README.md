# AEGIS-LANDER
3D reusable rocket landing game and simulator by Nikhil Chary Sriramoju.

- Game: `/play.html` (12-level campaign and daily challenge, touch, keyboard and gamepad controls)
- Lab: `/` (autopilot benchmark and gain tuning)
- Flight data center: history, trends, CSV/JSON export
- Neural pilot: a small network trained in the browser to imitate the guidance law (not reinforcement learning)
- AI copilot: Groq, Gemini and Claude, alone or combined

## Run
`npm start` (port 3000), `npm test`, or `docker compose up --build`.

## Deploy
Import in Vercel (preset: Other). Set any of `GROQ_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, then redeploy. Never commit keys.

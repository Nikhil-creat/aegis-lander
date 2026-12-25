# AEGIS-LANDER
Rocket landing simulator by Nikhil Chary Sriramoju.

Deploy: push to GitHub, import in Vercel (framework preset: Other), then add any of
GROQ_API_KEY, GEMINI_API_KEY, ANTHROPIC_API_KEY in Project Settings > Environment Variables and redeploy.
Optional model overrides: GROQ_MODEL, GEMINI_MODEL, ANTHROPIC_MODEL.
The rate limit is per server instance only; never commit keys.

## Run and test
`npm start` (port 3000), `npm test`, or `docker compose up --build`.

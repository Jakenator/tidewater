# Tidewater

Browser cave-diving horror game (three.js, single `index.html`), being turned into a multiplayer game with proximity voice.

- `index.html`, `lamplighter.glb.txt`: the game, served as a static site.
- `api/token.js`: Vercel serverless function that mints LiveKit tokens (`/api/token?room=...&name=...`).

## Deploy (Vercel)
Import the repo with Framework Preset "Other", no build command, output directory = repo root.
Set env vars `LIVEKIT_URL` (wss://...livekit.cloud), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.

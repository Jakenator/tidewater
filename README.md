# Tidewater

Browser cave-diving horror game (three.js, single `index.html`), being turned into a multiplayer game with proximity voice.

- `index.html`, `lamplighter.glb.txt`: the game, served as a static site.
- `api/token.js`: Vercel serverless function that mints LiveKit tokens (`/api/token?room=...&name=...`).

## Deploy (Vercel)
Import the repo with Framework Preset "Other", no build command, output directory = repo root.
Set env vars `LIVEKIT_URL` (wss://...livekit.cloud), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.

## Playing together
In the menu, open **Play together**, pick a crew code, and have one person **Host** and the rest **Join**. The host presses *Enter the cave*, and everyone is pulled into the same cave.

- The host runs the Lamplighter, the angler, the tide clock and the chest; everyone else follows the host's snapshots. The monsters go after whoever is closest.
- Voices are positional (HRTF), dulled and dimmed by each bend of rock between you, washed in cave reverb, and gurgle when the speaker is underwater. Talking is noisy: the Lamplighter can hear it (`NETC.talk`).
- Press **N** to mute your microphone.
- Testing without LiveKit: open two tabs at `/?net=local&crew=test` (BroadcastChannel instead of LiveKit; add `&tone=1` to give each crewmate a test tone through the voice chain).

`vendor/livekit-client.umd.js` is livekit-client 2.26.3 (Apache-2.0).

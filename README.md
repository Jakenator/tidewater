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
- Voices are positional (HRTF) and carry about 15 m, measured along the tunnels: sound goes round corners, not through rock, and each corner dims and dulls it (more than 3 and it's gone). In the cave voices echo off the stone; underwater they're short, dull and only really heard by someone else underwater; out by the boat there's no echo at all. You also hear the cave echo your own voice (toggle in the pause menu). Tuning is in `VOX`. Divers who are lost can't be heard in the cave, but can still hear each other.
- Talking is noisy: normal talk carries 2.5 m to the monsters, shouting 9 m (`VOC` in index.html). The HUD voice meter shows your level and the loud mark.
- Each crewmate's voice volume can be set in the lobby list or the pause menu (saved by name).
- The parrot starts on the host's shoulder. Hold **Tab** to talk into its ear, let go and it flies to the nearest crewmate who isn't right beside you and repeats it, pitched up (`PARC`). Lost divers can hold Tab on the end screen and the parrot speaks for them wherever it is.
- Press **N** to mute your microphone.
- Testing without LiveKit: open two tabs at `/?net=local&crew=test` (BroadcastChannel instead of LiveKit; add `&tone=1` to give each crewmate a test tone through the voice chain).

`vendor/livekit-client.umd.js` is livekit-client 2.26.3 (Apache-2.0).

# Tidewater

Browser cave-diving horror game (three.js, no build step), being turned into a multiplayer game with proximity voice.

- `index.html` (page and menus), `css/game.css`, `js/`, `lamplighter.glb.txt`: the game, served as a static site.
- `api/token.js`: Vercel serverless function that mints LiveKit tokens (`/api/token?room=...&name=...`).

## Code map
The files in `js/` are plain scripts sharing one scope, loaded in this order by `index.html`. The order matters, and top-level names must be unique across all of them.

| File | What's in it |
| :-- | :-- |
| `theme.js` | Tidewater's words and settings for the files both games share. |
| `core.js` | Constants, small helpers and the maze generator. |
| `player-body.js` | The renderer and lights, the first-person hands and lantern, and the pirate body everyone wears. |
| `marks.js` | The scratches on the walls: one growing mesh, shared by the whole crew. |
| `cave.js` | Textures, noise, the natural-tunnel shape and buildWorld(), which turns a maze into the cave. |
| `outside.js` | The cove, the rowboat, the ship, the sea and the sky. |
| `viewer.js` | The "Customize your pirate" viewer, the pixel/dither pass and window resizing. |
| `audio.js` | Sound effects, all made in code with Web Audio. |
| `game.js` | Game state (G, P, NET), starting, pausing, and keyboard and mouse input. |
| `lamplighter.js` | The Lamplighter: loading, senses, behaviour, the grab, and the debug view. Tuning: MC and MJ. |
| `player.js` | Your hands and scratching, collision, and update(): one step of a dive. |
| `rats.js` | The rat packs. Tuning: RC. |
| `chest.js` | The chest: carrying, dropping and loading it. Tuning: CARRY. |
| `deep-water.js` | High tide: the sitting Lamplighter, the angler, and the two death scenes. Tuning: SITC and ANGC. |
| `maps.js` | The end screen, the drawn maps and the cave preview. |
| `render.js` | Drawing a frame, and the main loop. |
| `menu.js` | Cave settings and the main, pause and end screen buttons. |
| `net.js` | Multiplayer: joining a crew, messages, crewmates, shared scratches, and the host running the monsters and chest. |
| `voice.js` | Proximity voice, your voice meter, volumes, devices, and the F8 and F9 readouts. Tuning: VOX and VOC. |
| `parrot.js` | The parrot messenger. Tuning: PARC. |
| `lobby.js` | Menu screens, the crew lobby and the pirate colours. |
| `main.js` | Starts the game. Loaded last. |

## Blackout Site (the raptor game)
`blackout.html` is a second game on the same site: a powered-down facility, sliding doors, raptors. It loads the shared files from `js/` (`core`, `marks`, `viewer`, `audio`, `game`, `net`, `voice`, `lobby`) and its own from `blackout/`, so a fix to voice or crews reaches both games. Its crew codes get a `bs-` prefix on the voice server, so the two games' crews never meet. The `blackout/` files swap out a shared function by assigning over it (`netBody=function...`); a change to a shared file needs a quick check in both games.

| File | What's in it |
| :-- | :-- |
| `theme.js` | Words and settings for the shared files. |
| `facility.js` | The layout generator: starts from one of Tidewater's wild mazes (`genMaze` in `js/core.js`) and turns it into crooked corridors, linked rooms, doors, furniture, lamps, windows, the power room and the gate. Tuning: FCFG (layout), DOOR, GATE, POWER. |
| `world.js` | Textures, the baked light grid, buildWorld(), doors, windows and glass, collision and pathfinding. |
| `scientist.js` | The renderer, your hands, flashlight and marker, and the scientist body. |
| `raptor-model.js` | The raptor: low-poly body, painted hide, skeleton and animation, all made in code. Colours are in RM. |
| `raptors.js` | Senses, behaviour, breaking in. Tuning: RAP (speeds, sight, hearing, door time) and WAVES (how often and how many). |
| `sounds.js` | Every sound, made in code: claws, caw, screech, doors, glass, gate. |
| `player.js` | Walking, doors, lockers, the breaker, the gate, being caught, and update(). |
| `radio.js` | The walkie-talkie (Tab). Tuning: RADIO. |
| `net.js` | What the host sends about raptors, doors, power and the gate. |
| `maps.js`, `render.js`, `menu.js`, `main.js` | End screen and plans, drawing a frame, menus, startup. |

Debug keys, with the debug view on (`` ` ``): M summon a raptor, H harmless raptors, P power, G jump to the gate.

## Deploy (Vercel)
Import the repo with Framework Preset "Other", no build command, output directory = repo root.
Set env vars `LIVEKIT_URL` (wss://...livekit.cloud), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.

## Playing together
In the menu, open **Play together**, pick a crew code, and have one person **Host** and the rest **Join**. The host presses *Enter the cave*, and everyone is pulled into the same cave.

- The host runs the Lamplighter, the angler, the tide clock and the chest; everyone else follows the host's snapshots. The monsters go after whoever is closest.
- Voices are positional (HRTF) and carry about 15 m, measured along the tunnels: sound goes round corners, not through rock, and each corner dims and dulls it (more than 3 and it's gone). In the cave voices echo off the stone; underwater they're short, dull and only really heard by someone else underwater; out by the boat there's no echo at all. The cave can echo your own voice too (off by default; tick it in the pause menu if you're on headphones). Tuning is in `VOX`. Divers who are lost can't be heard in the cave, but can still hear each other.
- Talking is noisy: normal talk carries 2.5 m to the monsters, shouting 9 m (`VOC` in js/voice.js). The HUD voice meter shows your level and the loud mark.
- Each crewmate's voice volume can be set in the lobby list or the pause menu (saved by name).
- The parrot starts on the host's shoulder. Hold **Tab** to talk into its ear, let go and it flies to the nearest crewmate who isn't right beside you and repeats it, pitched up (`PARC`). Lost divers can hold Tab on the end screen and the parrot speaks for them wherever it is.
- Press **N** to mute your microphone. **F8** shows a voice check per crewmate, **F9** the voice link readout (ping, loss, a 40 s history).
- Testing without LiveKit: open two tabs at `/?net=local&crew=test` (BroadcastChannel instead of LiveKit; add `&tone=1` to give each crewmate a test tone through the voice chain).

`vendor/` holds the libraries the page loads: livekit-client 2.26.3 (Apache-2.0), and three.js r128 with its GLTFLoader (npm `three@0.128.0`, MIT).

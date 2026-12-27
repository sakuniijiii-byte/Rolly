# Rolly 🧀🐭

A tiny 3D story game built with **Three.js + Vite**. You are a little mouse who
wakes up — with **no cheese at all** — in a cold, dark, dirty basement.
Somewhere in the cobwebbed corner sits a forgotten **wheel of cheese**, guarded
by the cockroach gang that lives down here. Find it, fight for it, climb on,
and **roll** out through the glowing exit door.

## The story in 4 beats

1. **Wake up** — no cheese, no friends, just dripping rusty pipes and one
   flickering bulb.
2. **Search** the basement for something to *ride*. (Hint: the far NW corner,
   behind the crates — look for the warm glow.)
3. **Fight** — the cockroach gang (plus one big boss roach) swarms you when you
   get close to their cheese. Punch with `Space`/click, dash-roll with `Shift`.
   Every kill restores a little vitality.
4. **Claim & roll out** — press `E` to claim the wheel, hop on top, and roll
   all the way across the basement to the blue-glowing exit. Don't die!

## Controls

| Action | Keys |
| --- | --- |
| Move | `W A S D` / arrow keys |
| Look around | mouse (click to capture), or hold + drag |
| Attack | `Space` or left-click |
| Dash / roll | `Shift` |
| Claim cheese | `E` (when prompted) |

### Touch / mobile controls

On touch devices a control layer appears automatically (or tap the 🎮 button
in the top-left to show/hide it anywhere):

- **Left joystick** — virtual stick to move Rolly (drag anywhere on the stick).
- **Drag the screen** with another finger to look around the camera.
- **🥊 HIT** — big button; tap or hold to punch the cockroaches.
- **💨 ROLL** — dash-roll (i-frames while rolling!).
- **🧀 USE** — claim the cheese wheel; it pulses when you're close enough.

## Run it

```bash
npm install
npm run dev      # dev server on http://0.0.0.0:5173
npm run build    # production build into dist/
```

## How it was made

- **Engine:** Three.js 0.160 (WebGL), ACES tone mapping, soft shadows,
  UnrealBloom post-processing, exponential fog, drifting dust motes.
- **Models/textures are procedural** (code-built meshes + canvas-generated
  textures in `src/textures.js`) so the game is fully self-contained — the
  mouse, cockroaches, cheese wheel, crates, pipes and basement are all
  generated at load. No external model downloads are needed at runtime.
- **Reference images** gathered with image search live in
  `game/assets/refs/` (dark concrete basements, cartoon mouse character
  design, yellow cheese wheels, giant cockroach art) and drove the art
  direction: grimy concrete + rust, one warm hanging bulb, big-eared gray
  mouse, glossy brown roaches with glowing eyes. The clean (watermark-free)
  ones are also **used directly in the game** via `public/refs/` +
  `public/portraits/`: basement photos in the loading slideshow and concept
  gallery, a photo-concrete crop from basement ref #2 as the pillar texture,
  mouse/roach reference portraits in the HUD, and the cheese-wheel reference
  as the touch USE-button icon.
- **Generated concept art** in `public/art/` (`basement_hero.jpg` is the
  loading-screen backdrop; `mouse_hero.jpg` / `roach_gang.jpg` were used as
  character design targets for the procedural models).
- **Matched to the images:** the mouse was rebuilt from `mouse_hero.jpg`
  (red cape with gold trim, strap + gold medallion, boots, tiny sword, pink
  tail, fur texture); the cockroaches became the upright "Roach Crew"
  gangsters from `roach_gang.jpg` (boss in jacket + gold chain, goggles /
  hoodie / bandana / bruiser variants, glowing eyes, curling antennae); the
  basement gained the photo's peeling plaster + exposed brick, stenciled
  signs, pillar, shelving, valve wheel, trash, papers, reflective puddles and
  drain grate. Three new splash illustrations (`intro_splash.jpg`,
  `fight_hero.jpg`, `ride_hero.jpg`) illustrate the story cards.

## Layout

```
index.html          shell, HUD, story cards, styles
src/main.js         game orchestration: renderer, bloom, camera, story beats
src/world.js        the basement: room, bulb flicker, colliders, cheese nook
src/mouse.js        player mouse mesh, movement, attack/roll combat
src/cockroach.js    roach gang mesh + chase/attack AI + health bars
src/cheese.js       the hidden, rideable cheese wheel
src/input.js        keyboard + pointer-lock / drag mouse-look + touch-look
src/touchui.js      on-screen joystick + HIT / ROLL / USE buttons
src/textures.js     procedural canvas textures (concrete, rust, cheese…)
src/ui.js           HUD wiring (objectives, toasts, story cards)
```

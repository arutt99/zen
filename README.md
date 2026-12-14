# Moss & Bell

A calm, open-ended caretaking game: restore an overgrown mountain valley one branch and stone at a
time, watch it heal, follow a trail to a bamboo grove, decorate home through the seasons, and sit still when you want to. Phone and PC are equals, in the browser.

- **The plan:** [`Moss_and_Bell_Plan_v2.md`](Moss_and_Bell_Plan_v2.md) (v1 kept for reference)
- **Current phase and checklist:** [`TASKS.md`](TASKS.md)
- **Rules for coding agents:** [`AGENTS.md`](AGENTS.md)
- **Art rules:** [`docs/ART_PIPELINE.md`](docs/ART_PIPELINE.md) · reference image [`docs/art-reference.jpg`](docs/art-reference.jpg)
- **Changes:** [`docs/CHANGELOG.md`](docs/CHANGELOG.md)

![Following the wind in the restored autumn valley](docs/wind/autumn.jpg)

## Listen to the valley

[Hear a 46-second excerpt of Air Between the Eaves](docs/wind/Air-Between-the-Eaves.mp3).
The game plays this original score live in the browser. Touch the game or press a key to start sound.
Each place has a melody. The music slows at night and leaves more space when you sit.

Try **L** or the wind button near the old gate. Follow the lights to the stone and press **E** to read.
Listen for the four notes that answer you. Open **B** and tap the page to hear them again. Each of
the 19 poems, notes and seasonal finds has a different phrase that can return in the music.
The lights bend around ponds, tree trunks and buildings. Press **L** again to let them go.
The button disappears when there is nothing left to find here in the current season and restoration state.

## Take a walk

Open the menu with **Esc** or **☰**. Under **World**, turn on **Wander only** to walk without
chopping, gathering, depositing or seeing work markers. You can still read stones, collect finds,
sit, perform rituals and take open trails. Select **Resume work** to build again.

Try **Golden hour** or **Dusk** and select **Save a landscape photo**. The PNG uses your
current camera and render resolution, without menus or guide lights. Use **Follow my clock**
to return to local time.

**Saves** shows whether the browser can keep your progress. Download a backup before changing
browsers, moving from the offline file to the hosted game, or clearing site data. Restore it
from the same menu on the other device. Confirming replaces the destination game and its settings.
Backups are local JSON files and never leave your device unless you move them.

## Run it

Needs Node 20+.

```sh
npm install
npm run build      # -> dist/index.html, one self-contained offline file
npm run serve      # http://localhost:5173 (also prints a LAN address for your phone)
npm run dev        # rebuild on every change (development build, data errors shown on screen)
```

You can also open `dist/index.html` straight from disk. To try it on a phone, run `npm run serve`
on a computer on the same Wi-Fi and open the printed `phone:` address, or download the
`moss-and-bell-build` artifact from a CI run.

**GitHub Pages:** every push to `main` publishes the build to https://arutt99.github.io/zen/
(`.github/workflows/pages.yml`; it can also be run by hand from the Actions tab). One-time setup:
repo Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Checks

```sh
npm run typecheck  # strict TypeScript
npm test           # headless unit tests (sim, save, data), node:test
npm run smoke      # browser smoke test at phone and laptop sizes (needs Playwright installed)
node scripts/wander.cjs  # wind, touch menu, photo, backup and restore (Playwright)
npm run shots      # phase screenshot set into docs/phase5 (needs Playwright; slow with software GL)
```

CI (`.github/workflows/ci.yml`) runs typecheck, tests and build on every push and keeps the built
file as a downloadable artifact.

## Controls

| Action | Phone | PC |
|---|---|---|
| Move | Floating joystick, left 60% of the screen | WASD / arrows / left stick / d-pad |
| Gather, deposit | Automatic: walk up to a tree, a mossy boulder, a bamboo clump or the build site | Automatic |
| Travel | Walk out along a trail; or the map board (once a second place is found) | Same; on the map ←/→ and E |
| Context action (sit, read, ring, rake, light, tea, map) | The round button that appears when useful | E / Space / Enter / gamepad A |
| Zoom (two presets) | Pinch | Mouse wheel, `-`/`=`, bumpers |
| Field notes (finds, friends, poems and notes) | Book button | B |
| Decorate at home (place, turn, remove; a building's style) | Sprout button, then the tray; ⟳ turns | F, then E place/remove/style, R turn, Q put back |
| Menu (quality, sound, season, hemisphere, time of day, music, nature, effects, larger print, contrast, reduced motion, keyboard bindings; `?trial` shows the old art trial) | ☰ button | Esc / Start |

Use `?fps` for the frame counter. On touch devices Medium caps resolution at 1.5×.
The reduced-motion option removes camera anticipation and automatic pullbacks, holds the guiding
lights still and skips interface transitions. The world still animates. Keyboard letters can be
reassigned in Settings. Arrows, Enter and Space remain available.

## Engine

The engine is copied from the owner's game **Lanternfall** (`arutt99/eGiAdMfElS`, `games/lanternfall`) and
adapted; Lanternfall itself is untouched. `TASKS.md` lists which file came from where.

## Layout

```
src/
  main.ts          boot, game loop, HUD wiring
  core/            save (versioned, corrupt-safe), clock (seasons) + time-of-day blending, seasonal presets, seeded random + noise, frame pacing
  data/            places (layout, exits and arrivals, map board, sit spots, words, restoration props), buildings (+ kit styles), gathering
                   balance, feel, look presets, time-of-day presets and day cycles, characters, animals,
                   rituals, words (opening, poems, notes), seasons (Bold), seasonal finds,
                   decorations, quality tiers, data validation
                   (all tunable numbers live here)
  sim/             headless rules (no three.js): state (facts), progress (derived), core loop (beat,
                   gather, deposit, regrowth, exits), decorating rules, gather nodes, animal wandering, pacing and journey bots, island geometry,
                   proximity, walker
  render/          engine + post chain, active look, painterly materials, model builder, decor (Zen kit, seasonal finds), seasonal crowns + snow + ground cover, thumbnails,
                   stage, camera, caretaker, deer, gather nodes, building kits (shelter, garden, hall, bell
                   tower, wind shrine, tea house), restoration layer, crane, mist, effects, particles
  audio/           synth kit, audio engine (buses, sound bank, ambience loops), sound recipes, ambience mix
  ui/              keyboard / gamepad / touch joystick input, touch detection
public/            HTML shell, web manifest, icon (inlined into the build)
scripts/           build, serve, test runner, browser smoke test
tests/             unit tests
```

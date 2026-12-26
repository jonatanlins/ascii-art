# NitroSH

![NitroSH Demo](assets/demo.gif)

A zero-dependency pseudo-3D terminal arcade racer heavily inspired by SNES *Top Gear* (1992), built in pure Node.js (ESM) with 24-bit TrueColor half-block rendering and 256-color fallback.

## Features

- **Classic pseudo-3D road engine**: Hills, sweeping curves, blind crests, alternating rumble strips, lane markers, checkered start/finish line, distance fog, twinkling night stars, and parallax horizons.
- **4 handcrafted tracks**:
  - **Sunset Coast** (`USA`) — golden sunset sky, ocean shimmer, palms, and coastal sweepers
  - **Neon Tokyo** (`JPN`) — midnight skyline, cyan/magenta neon lamps, and fast chicanes
  - **Alpine Pass** (`DEU`) — snow-capped peaks, pine forests, and roller-coaster elevation
  - **Sahara Sunrise** (`EGY`) — distant pyramids, cacti, blistering straights, and tight hairpins
- **4 selectable cars**:
  - **Crimson GT** — balanced speed & nitro (`260 km/h`)
  - **Apex White** — razor cornering & eco tank (`250 km/h`)
  - **Violet Fury** — highest top speed & longest nitro (`274 km/h`)
  - **Cyber Teal** — quickest launch & forgiving off-road grip (`254 km/h`)
- **Top Gear gameplay loop**:
  - 5-speed **Automatic / Manual** gearbox (with sweet-spot shift boost in manual mode)
  - **3 Nitro charges** per race with FOV warp, twin exhaust flames, and speed lines
  - **Fuel & Pit Lane strategy**: right-side pit lane near the end of each lap refuels at high speed without off-road penalties; running dry drops to limp mode instead of soft-locking
  - **Slipstream drafting**, rival weaving with light rubber-banding, bumper & roadside collisions
  - **Single Race** and **4-race Grand Prix** championship points (`10, 6, 4, 3, 2, 1`)
- **Terminal-friendly controls**:
  - Two-stage hold-decay steering with instant counter-steer reversal
  - **Auto-Throttle ON by default** (toggle with `T` or pass `--manual-gas`)

## Quick Start

From the repository root:

```bash
npm run nitrosh
# or via the unified launcher:
node bin/ascii-art.mjs nitrosh
```

Launch straight into a track or demo autopilot race:

```bash
node projects/nitrosh/bin/nitrosh.mjs --track tokyo --car violet
node projects/nitrosh/bin/nitrosh.mjs --gp --car apex --difficulty ace
node projects/nitrosh/bin/nitrosh.mjs --demo
```

## CLI Options

| Flag | Description |
| --- | --- |
| `--track <coast\|tokyo\|alpine\|sahara>` | Start immediately on a specific track |
| `--car <crimson\|apex\|violet\|cyber>` | Select car (default: `crimson`) |
| `--difficulty <rookie\|pro\|ace>` | Rival difficulty (default: `pro`) |
| `--gp` | Start 4-race Grand Prix cup |
| `--manual` | Use manual 5-speed gearbox |
| `--manual-gas` | Disable auto-throttle (hold `Up` / `W`) |
| `--demo` | Watch live autopilot race |
| `--fps <15-60>` | Target frame rate (default: `30`) |
| `--cols <n>` / `--rows <n>` | Override terminal dimensions |
| `--seed <n>` | Deterministic seed |
| `--benchmark <frames>` | Run headless benchmark and print timings |
| `--snapshot <path>` | Render a single frame (`.txt` plain ASCII or ANSI) |
| `--time <seconds>` | Simulation time for `--snapshot` (default: `4.0`) |

## Controls

| Key | Action |
| --- | --- |
| `Left` / `Right` or `A` / `D` | Steer |
| `Down` / `S` | Brake |
| `Up` / `W` | Cancel brake / accelerate in manual-gas mode |
| `Space` / `N` | Fire Nitro boost |
| `X` / `E` and `Z` / `C` | Shift up / down (manual gearbox) |
| `T` | Toggle Auto-Throttle |
| `G` | Toggle Automatic / Manual gearbox |
| `P` | Pause / resume |
| `R` | Restart race |
| `M` | Return to menu (from pause or results) |
| `Q` / `Esc` / `Ctrl+C` | Quit cleanly and restore terminal |

## Testing & Benchmarking

```bash
npm test
npm run bench:nitrosh
node projects/nitrosh/bin/nitrosh.mjs --snapshot /tmp/nitrosh.txt --time 4.0 --seed 42
```

## Architecture

```text
projects/nitrosh/
├── bin/nitrosh.mjs        # CLI flags, TTY menu/race loop, benchmark & snapshot
├── src/
│   ├── core/              # Deterministic PRNG & color/fog math
│   ├── data/              # Cars, rivals, difficulties & 4 handcrafted tracks
│   ├── engine/            # PixelCanvas, sprites, pseudo-3D renderer & ANSI presenter
│   ├── game/              # Terminal input, physics, rival AI/autopilot & RaceSession
│   └── ui/                # Retro bottom instrument cluster HUD & overlays
├── scripts/               # Headless asciicast demo recorder & GIF renderer
└── test/nitrosh.test.mjs  # Offline deterministic verification suite
```

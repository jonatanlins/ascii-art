# CLI Fire

![CLI Fire Demo](assets/demo.gif)

The classic **Doom cellular fire algorithm** running in your terminal, built in pure **Node.js (ESM, zero dependencies)** with **24-bit TrueColor** half-block rendering (`▀` / `▄`) and a 256-color fallback.

## Features

- **Classic Doom Fire Palette:** Exact 37-color heat gradient from dark ember to white-hot flame.
- **Double Vertical Resolution:** Upper/lower half-block characters with run-length SGR deduplication and Synchronized Output (`\x1b[?2026h` / `\x1b[?2026l`).
- **Interactive Controls:** Live heat intensity, wind drift, pause/resume, and optional status HUD.
- **Deterministic Mode:** Optional `--seed` flag for reproducible simulations and demo recordings.
- **Crash-Safe Terminal Lifecycle:** Alternate screen, resize reflow, and clean restoration on exit or crash via [`shared/terminal.mjs`](../../shared/terminal.mjs).

## Requirements

- **Node.js ≥ 20**
- A terminal emulator with **24-bit TrueColor** support (automatically falls back to 256-color when `COLORTERM` isn't set)

## Quick Start

```bash
git clone https://github.com/jonatanlins/ascii-art.git
cd ascii-art
npm run fire
```

Or run directly with Node:

```bash
node projects/fire/bin/fire.mjs
```

Optional local CLI link (from repository root):

```bash
npm link
cli-fire
```

## Live Controls

| Key | Action |
| --- | --- |
| `Space` | Pause / resume simulation |
| `↑` / `+` | Increase flame intensity |
| `↓` / `-` | Decrease flame intensity |
| `←` / `→` | Adjust horizontal wind drift (`-2` to `+2`) |
| `h` / `?` | Toggle minimalist bottom HUD bar |
| `q` / `Esc` / `Ctrl+C` | Quit cleanly and restore terminal |

## CLI Options

```text
cli-fire [options]

Options:
  --fps <n>          Target frames per second (1-60, default: 20)
  --intensity <0-36> Flame source intensity (default: 36)
  --wind <-2..2>     Horizontal wind drift (default: 0)
  --hud              Show bottom status bar
  --cols <n>         Override terminal columns
  --rows <n>         Override terminal rows
  --seed <n>         Deterministic random seed
  --help, -h         Show this help message
```

## Scripts

```bash
npm start           # Launch CLI Fire
npm test            # Run fire simulation and renderer tests
npm run record:demo # Regenerate assets/demo.gif (requires agg + ffmpeg)
```

## License

[MIT](../../LICENSE) © 2026 Jonatan Lins

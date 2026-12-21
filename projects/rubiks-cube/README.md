# CLI Rubik's Cube

![CLI Rubik's Cube Demo](assets/demo.gif)

A **real-time 3D Rubik's Cube for your terminal**, built in pure **Node.js (ESM, zero dependencies)**. It uses a tiny software rasterizer with perspective projection and a z-buffer, and draws filled, colored stickers with half-block characters (`▀`) for double vertical resolution.

## Features

- **True 3D:** free rotation of the view, perspective camera, z-buffered faces.
- **Smooth animated turns:** each layer rotates over ~200 ms; fast typing queues moves and speeds them up.
- **Full cube logic:** all six faces, clockwise and counter-clockwise turns, scramble and reset.
- **Zero dependencies:** only Node.js built-ins; the terminal is always restored on exit or crash.
- **Truecolor with fallback:** 24-bit color, or 256-color when `COLORTERM` isn't set. Reflows on terminal resize.

## Requirements

- **Node.js ≥ 18**
- A terminal with 24-bit color (Kitty, Ghostty, WezTerm, Alacritty, iTerm2, Windows Terminal, ...)

## Quick Start

```bash
git clone https://github.com/jonatanlins/ascii-art.git
cd ascii-art
npm run cube
```

Or run directly with Node:

```bash
node projects/rubiks-cube/bin/cube.js
```

Or link it as a command (from repository root):

```bash
npm link
cli-rubiks-cube
```

## Controls

| Key | Action |
| --- | --- |
| `u` `d` `l` `r` `f` `b` | Turn Up / Down / Left / Right / Front / Back face clockwise |
| `U` `D` `L` `R` `F` `B` (Shift) | Turn that face counter-clockwise |
| `←` `→` `↑` `↓` | Rotate the view |
| `Space` | Scramble (20 random moves) |
| `Backspace` | Reset to solved |
| `q` / `Ctrl+C` | Quit and restore the terminal |

The help bar shows `[solved]` when the cube is solved.

## How it works

| File | Role |
| --- | --- |
| [`src/cube.js`](src/cube.js) | Cubie state and move logic (position + sticker normals, exact 90° turns) |
| [`src/math.js`](src/math.js) | Vector and 3×3 matrix helpers |
| [`src/render.js`](src/render.js) | Rasterizer: projection, z-buffer, ANSI output |
| [`src/terminal.js`](src/terminal.js) | Raw input, animation queue, main loop, terminal lifecycle |

## Scripts

```bash
npm start           # Launch the cube
npm test            # Run the cube-logic and renderer tests
npm run record:demo # Regenerate assets/demo.gif (requires agg + ffmpeg)
```

`assets/demo.gif` is generated headlessly by [`scripts/record-demo.mjs`](scripts/record-demo.mjs) and [`scripts/render-media.sh`](scripts/render-media.sh).

## License

[MIT](../../LICENSE) © 2026 Jonatan Lins

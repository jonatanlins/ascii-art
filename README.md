# ASCII Art

A collection of **real-time terminal ASCII & TrueColor art animations** built in pure **Node.js (ESM, zero dependencies)**.

Clone once, run immediately — no `npm install` or `node_modules/` required.

## Projects

### [CLI Ocean](projects/ocean/README.md)

![CLI Ocean Demo](projects/ocean/assets/demo.gif)

A procedural 3D underwater terminal animation engine with `2×2` supersampling, physically inspired Beer-Lambert water absorption, animated caustics, god rays, 4 seamlessly blending biomes, and articulated 3D marine fauna.

```bash
npm run ocean
```

---

### [CLI Rubik's Cube](projects/rubiks-cube/README.md)

![CLI Rubik's Cube Demo](projects/rubiks-cube/assets/demo.gif)

An interactive 3D Rubik's Cube powered by a tiny software rasterizer with perspective projection, z-buffering, smooth animated layer turns, scramble/reset, and 256-color fallback.

```bash
npm run cube
```

---

### [CLI Fire](projects/fire/README.md)

![CLI Fire Demo](projects/fire/assets/demo.gif)

The classic Doom cellular fire algorithm rendered with double-vertical-resolution half-block characters (`▀` / `▄`), live flame intensity and wind drift controls, optional HUD, and deterministic seeding.

```bash
npm run fire
```

---

### [NitroSH](projects/nitrosh/README.md)

![NitroSH Demo](projects/nitrosh/assets/demo.gif)

A zero-dependency pseudo-3D terminal arcade racer heavily inspired by SNES *Top Gear* (1992), featuring 4 handcrafted tracks, 4 selectable cars, 5-speed automatic/manual gearbox, Nitro boosts, fuel & Pit Lane strategy, slipstream drafting, and Grand Prix mode.

```bash
npm run nitrosh
```

---

## Requirements

- **Node.js ≥ 20** (tested on Node.js 20 and 24)
- A terminal emulator with **24-bit TrueColor** support (Kitty, Ghostty, WezTerm, Alacritty, iTerm2, Windows Terminal, etc.) — `fire` and `rubiks-cube` also fall back to 256-color automatically.

## Quick Start

```bash
git clone https://github.com/jonatanlins/ascii-art.git
cd ascii-art
npm start            # Interactive project picker
```

Launch a specific project directly (forwarding any CLI flags):

```bash
npm run ocean
npm run fire
npm run cube
npm run nitrosh
node bin/ascii-art.mjs ocean --biome abyss --hud
```

Optional global CLI link:

```bash
npm link
ascii-art            # Interactive picker
ascii-art fire --hud # Or cli-ocean / cli-fire / cli-rubiks-cube / nitrosh
```

### Run with Nix

Run directly without cloning (requires Nix with flakes enabled):

```bash
nix run github:jonatanlins/ascii-art            # Interactive picker
nix run github:jonatanlins/ascii-art#ocean      # CLI Ocean
nix run github:jonatanlins/ascii-art#fire       # CLI Fire
nix run github:jonatanlins/ascii-art#cube       # CLI Rubik's Cube
nix run github:jonatanlins/ascii-art#nitrosh    # NitroSH
nix run github:jonatanlins/ascii-art#ocean -- --biome abyss --hud
```

Install all five CLIs (`ascii-art`, `cli-ocean`, `cli-fire`, `cli-rubiks-cube`, `nitrosh`) into your profile:

```bash
nix profile install github:jonatanlins/ascii-art
```

For NixOS / Home Manager, add this repo as a flake input and apply `overlays.default` (exposes `pkgs.ascii-art`). To enter a lightweight Node.js dev shell locally:

```bash
nix develop
```

## Repository Structure

```text
ascii-art/
├── flake.nix                # Nix flake (packages, apps, devShell, overlay, formatter)
├── package.nix              # Standalone callPackage-compatible Nix derivation
├── bin/ascii-art.mjs        # Unified CLI launcher & interactive TTY picker
├── shared/                  # Reusable zero-dependency terminal & media utilities
│   ├── ansi.mjs             # ANSI constants, TrueColor/256-color helpers, half-block renderer
│   ├── terminal.mjs         # Alternate screen, raw key/CSI parser, crash-safe teardown
│   ├── asciicast.mjs        # Headless asciicast v2 JSONL writer
│   ├── scripts/render-cast.sh  # Shared agg + ffmpeg palettegen GIF/MP4 pipeline
│   └── test/shared.test.mjs
├── projects/
│   ├── ocean/               # Procedural 3D underwater engine
│   ├── fire/                # Classic Doom fire algorithm
│   ├── rubiks-cube/         # Interactive 3D Rubik's Cube
│   └── nitrosh/             # Top Gear-inspired pseudo-3D terminal racer
└── .github/workflows/ci.yml # Node 20 & 24 test + smoke checks, Nix flake check
```

## Adding a New Project

1. Create `projects/<name>/` with `bin/`, `src/`, `test/`, `package.json`, and `README.md`.
2. Reuse `shared/ansi.mjs`, `shared/terminal.mjs`, and `shared/asciicast.mjs` via relative ESM imports.
3. Register the project in root [`bin/ascii-art.mjs`](bin/ascii-art.mjs), [`package.json`](package.json) (`bin` and `scripts`, plus `test`), and `apps` in [`flake.nix`](flake.nix) (binaries in `package.nix` are wrapped automatically from `package.json`).
4. Add a demo GIF (`assets/demo.gif`) and link it in this README.

## Scripts & Testing

```bash
npm start             # Launch interactive project picker
npm test              # Run all 5 test suites (shared, ocean, fire, rubiks-cube, nitrosh)
npm run ocean         # Launch CLI Ocean
npm run fire          # Launch CLI Fire
npm run cube          # Launch CLI Rubik's Cube
npm run nitrosh       # Launch NitroSH
npm run bench:ocean   # Run 120-frame headless CLI Ocean benchmark
npm run bench:nitrosh # Run 120-frame headless NitroSH benchmark
```

## License

[MIT](LICENSE) © 2026 Jonatan Lins

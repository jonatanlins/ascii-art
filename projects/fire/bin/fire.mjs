#!/usr/bin/env node
import { supportsTruecolor } from '../../../shared/ansi.mjs';
import { createTerminalSession } from '../../../shared/terminal.mjs';
import { FireSimulation, MAX_INTENSITY } from '../src/fire.mjs';

function printHelp() {
  console.log(`CLI Fire — Classic Doom Fire Algorithm in the Terminal

Usage:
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

Live Controls:
  Space              Pause / resume simulation
  Up / +             Increase flame intensity
  Down / -           Decrease flame intensity
  Left / Right       Adjust wind drift (-2 to +2)
  h / ?              Toggle HUD bar
  q / Esc / Ctrl+C   Quit cleanly and restore terminal`);
}

function parseArgs(argv) {
  const opts = {
    fps: 20,
    intensity: MAX_INTENSITY,
    wind: 0,
    hud: false,
    cols: 0,
    rows: 0,
    seed: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '--help':
      case '-h':
        opts.help = true;
        break;
      case '--fps':
        opts.fps = Math.max(1, Math.min(60, Number(argv[++i]) || 20));
        break;
      case '--intensity': {
        const val = Number(argv[++i]);
        opts.intensity = Number.isFinite(val) ? Math.max(0, Math.min(MAX_INTENSITY, Math.round(val))) : MAX_INTENSITY;
        break;
      }
      case '--wind': {
        const val = Number(argv[++i]);
        opts.wind = Number.isFinite(val) ? Math.max(-2, Math.min(2, Math.round(val))) : 0;
        break;
      }
      case '--hud':
        opts.hud = true;
        break;
      case '--cols':
        opts.cols = Math.max(10, Number(argv[++i]) || 0);
        break;
      case '--rows':
        opts.rows = Math.max(4, Number(argv[++i]) || 0);
        break;
      case '--seed': {
        const val = Number(argv[++i]);
        opts.seed = Number.isFinite(val) ? val : null;
        break;
      }
    }
  }

  return opts;
}

function formatHud(cols, { intensity, wind, fps, paused }) {
  const windLabel = wind === 0 ? '0' : wind > 0 ? `+${wind}` : `${wind}`;
  const state = paused ? ' [PAUSED]' : '';
  const left = ` CLI FIRE  intensity:${intensity}/${MAX_INTENSITY} | wind:${windLabel} | ${fps} FPS${state}`;
  const right = '[Space]Pause [↑↓]Heat [←→]Wind [h]HUD [q]Quit ';
  if (left.length + right.length + 1 <= cols) {
    return left + ' '.repeat(cols - left.length - right.length) + right;
  }
  return left.slice(0, cols).padEnd(cols, ' ');
}

function run(opts) {
  const truecolor = supportsTruecolor();
  let showHud = opts.hud;
  let paused = false;
  let timer = null;

  const getSize = () => ({
    cols: opts.cols || process.stdout.columns || 80,
    rows: opts.rows || process.stdout.rows || 24,
  });

  const initial = getSize();
  const sim = new FireSimulation(initial.cols, Math.max(2, initial.rows - (showHud ? 1 : 0)), {
    intensity: opts.intensity,
    wind: opts.wind,
    seed: opts.seed,
  });

  const syncSize = () => {
    const sz = getSize();
    sim.resize(sz.cols, Math.max(2, sz.rows - (showHud ? 1 : 0)));
  };

  let session;
  session = createTerminalSession({
    onResize: syncSize,
    onCleanup: () => {
      if (timer) clearInterval(timer);
    },
    onKey: (key) => {
      switch (key.name) {
        case 'ctrl+c':
        case 'escape':
        case 'q':
        case 'Q':
          session.stop(0);
          return;
        case 'space':
          paused = !paused;
          return;
        case 'up':
          sim.setIntensity(sim.intensity + 3);
          return;
        case 'down':
          sim.setIntensity(sim.intensity - 3);
          return;
        case 'left':
          sim.setWind(sim.wind - 1);
          return;
        case 'right':
          sim.setWind(sim.wind + 1);
          return;
      }

      if (key.ch === '+' || key.ch === '=') {
        sim.setIntensity(sim.intensity + 3);
      } else if (key.ch === '-' || key.ch === '_') {
        sim.setIntensity(sim.intensity - 3);
      } else if (key.ch === 'h' || key.ch === 'H' || key.ch === '?') {
        showHud = !showHud;
        syncSize();
      }
    },
  });

  session.start();

  const frameMs = Math.max(16, Math.round(1000 / opts.fps));
  const draw = () => {
    if (!paused) sim.step();
    const hudLine = showHud
      ? formatHud(sim.cols, { intensity: sim.intensity, wind: sim.wind, fps: opts.fps, paused })
      : null;
    session.write(sim.render({ truecolor, syncOutput: true, hudLine }));
  };

  draw();
  timer = setInterval(draw, frameMs);
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  printHelp();
} else {
  run(opts);
}

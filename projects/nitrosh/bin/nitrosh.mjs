#!/usr/bin/env node
import fs from 'node:fs';
import { supportsTruecolor } from '../../../shared/ansi.mjs';
import { createTerminalSession } from '../../../shared/terminal.mjs';
import { DIFFICULTIES, GP_POINTS, PLAYER_CARS } from '../src/data/cars.mjs';
import { TRACKS } from '../src/data/tracks.mjs';
import { PixelCanvas } from '../src/engine/canvas.mjs';
import { NitroPresenter } from '../src/engine/presenter.mjs';
import { renderRaceView } from '../src/engine/renderer.mjs';
import { InputController } from '../src/game/input.mjs';
import { RaceSession } from '../src/game/race.mjs';
import { buildHudLines, getHudRowCount } from '../src/ui/hud.mjs';
import {
  buildCountdownOverlays,
  buildFinishOverlays,
  buildMenuOverlays,
  buildPauseOverlays,
  buildTooSmallOverlay,
} from '../src/ui/screens.mjs';

function printHelp() {
  console.log(`NitroSH — Zero-Dependency Top Gear-Inspired Terminal Arcade Racer

Usage:
  nitrosh [options]

Options:
  --track <coast|tokyo|alpine|sahara>  Start immediately on a track
  --car <crimson|apex|violet|cyber>    Select car (default: crimson)
  --difficulty <rookie|pro|ace>        Rival difficulty (default: pro)
  --gp                                 Start 4-race Grand Prix cup
  --manual                             Use manual 5-speed gearbox
  --manual-gas                         Disable auto-throttle (hold Up/W)
  --demo                               Watch live autopilot race
  --fps <15-60>                        Target frame rate (default: 30)
  --cols <n>                           Override terminal columns
  --rows <n>                           Override terminal rows
  --seed <n>                           Deterministic race seed
  --benchmark <frames>                 Run headless benchmark and exit
  --snapshot <path>                    Render a single frame (.txt or ANSI)
  --time <seconds>                     Simulation time for --snapshot (default: 4.0)
  --help, -h                           Show this help message

Live Controls:
  Left/Right or A/D    Steer (two-stage hold-decay for terminals)
  Down or S            Brake
  Up or W              Cancel brake / accelerate (manual gas mode)
  Space or N           Fire Nitro boost (3 charges per race)
  X/E and Z/C          Shift up / down (manual gearbox)
  T                    Toggle Auto-Throttle on / off
  G                    Toggle Automatic / Manual gearbox
  P                    Pause / resume
  R                    Restart race
  M                    Return to menu (from pause/results)
  Q / Esc / Ctrl+C     Quit cleanly and restore terminal`);
}

function parseArgs(argv) {
  const opts = {
    track: null,
    car: 'crimson',
    difficulty: 'pro',
    gp: false,
    manual: false,
    manualGas: false,
    demo: false,
    fps: 30,
    cols: 0,
    rows: 0,
    seed: null,
    benchmark: 0,
    snapshot: null,
    snapshotTime: 4.0,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '--help':
      case '-h':
        opts.help = true;
        break;
      case '--track':
        opts.track = argv[++i];
        break;
      case '--car':
        opts.car = argv[++i];
        break;
      case '--difficulty':
        opts.difficulty = argv[++i];
        break;
      case '--gp':
        opts.gp = true;
        break;
      case '--manual':
        opts.manual = true;
        break;
      case '--manual-gas':
        opts.manualGas = true;
        break;
      case '--demo':
        opts.demo = true;
        break;
      case '--fps': {
        const val = Number(argv[++i]);
        opts.fps = Number.isFinite(val) ? Math.max(15, Math.min(60, Math.round(val))) : 30;
        break;
      }
      case '--cols': {
        const val = Number(argv[++i]);
        opts.cols = Number.isFinite(val) ? Math.max(40, Math.min(260, Math.round(val))) : 0;
        break;
      }
      case '--rows': {
        const val = Number(argv[++i]);
        opts.rows = Number.isFinite(val) ? Math.max(16, Math.min(80, Math.round(val))) : 0;
        break;
      }
      case '--seed': {
        const val = Number(argv[++i]);
        opts.seed = Number.isFinite(val) ? val : null;
        break;
      }
      case '--benchmark': {
        const val = Number(argv[++i]);
        opts.benchmark = Number.isFinite(val) ? Math.max(1, Math.round(val)) : 60;
        break;
      }
      case '--snapshot':
        opts.snapshot = argv[++i];
        break;
      case '--time': {
        const val = Number(argv[++i]);
        opts.snapshotTime = Number.isFinite(val) ? Math.max(0, val) : 4.0;
        break;
      }
    }
  }

  return opts;
}

function runBenchmark(opts) {
  const cols = opts.cols || 120;
  const rows = opts.rows || 40;
  const hudRows = getHudRowCount(rows);
  const viewH = Math.max(2, (rows - hudRows) * 2);
  const race = new RaceSession({
    trackId: opts.track || 'coast',
    carId: opts.car,
    difficultyId: opts.difficulty,
    seed: opts.seed ?? 42,
    manualGearbox: opts.manual,
    autopilot: true,
    skipCountdown: true,
  });
  race.canvasWidth = cols;
  race.canvasHeight = viewH;

  const canvas = new PixelCanvas(cols, viewH);
  const presenter = new NitroPresenter(cols, rows, { truecolor: true });
  const dt = 1 / 30;

  // Warmup
  for (let i = 0; i < 10; i++) {
    race.step(dt);
    renderRaceView(canvas, race, i * dt);
    const hud = buildHudLines(race, cols, rows, { truecolor: true, autoGas: true, timeSec: i * dt });
    presenter.present(canvas, hud);
  }

  const times = [];
  let totalBytes = 0;
  for (let f = 0; f < opts.benchmark; f++) {
    const t0 = performance.now();
    race.step(dt);
    renderRaceView(canvas, race, (f + 10) * dt);
    const hud = buildHudLines(race, cols, rows, { truecolor: true, autoGas: true, timeSec: (f + 10) * dt });
    const out = presenter.present(canvas, hud);
    const t1 = performance.now();
    times.push(t1 - t0);
    totalBytes += out.length;
  }

  times.sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  const p95 = times[Math.min(times.length - 1, Math.floor(times.length * 0.95))];
  const max = times[times.length - 1];
  const heapMb = (process.memoryUsage().heapUsed / (1024 * 1024)).toFixed(1);

  console.log(`NitroSH Benchmark (${opts.benchmark} frames @ ${cols}x${rows}, track=${race.track.id}, seed=${race.seed})`);
  console.log(`  avg: ${avg.toFixed(2)} ms/frame (${(1000 / avg).toFixed(1)} theoretical FPS)`);
  console.log(`  p95: ${p95.toFixed(2)} ms/frame | max: ${max.toFixed(2)} ms/frame`);
  console.log(`  avg ANSI payload: ${(totalBytes / opts.benchmark / 1024).toFixed(1)} KB/frame | heap: ${heapMb} MB`);
}

function runSnapshot(opts) {
  const cols = opts.cols || 120;
  const rows = opts.rows || 36;
  const hudRows = getHudRowCount(rows);
  const viewH = Math.max(2, (rows - hudRows) * 2);
  const race = new RaceSession({
    trackId: opts.track || 'coast',
    carId: opts.car,
    difficultyId: opts.difficulty,
    seed: opts.seed ?? 42,
    manualGearbox: opts.manual,
    autopilot: true,
    skipCountdown: true,
  });
  race.canvasWidth = cols;
  race.canvasHeight = viewH;

  const canvas = new PixelCanvas(cols, viewH);
  const presenter = new NitroPresenter(cols, rows, { truecolor: true });
  const dt = 1 / 30;
  const steps = Math.max(1, Math.round(opts.snapshotTime * 30));
  for (let i = 0; i < steps; i++) {
    race.step(dt);
  }

  const timeSec = steps * dt;
  renderRaceView(canvas, race, timeSec);
  const hud = buildHudLines(race, cols, rows, { truecolor: true, autoGas: true, timeSec });
  const isPlain = opts.snapshot.endsWith('.txt');
  const out = isPlain
    ? presenter.renderPlainSnapshot(canvas, hud, buildCountdownOverlays(race, cols, rows - hudRows)) + '\n'
    : presenter.present(canvas, hud, buildCountdownOverlays(race, cols, rows - hudRows), { syncOutput: false });

  fs.writeFileSync(opts.snapshot, out, 'utf8');
  console.log(`Snapshot written to ${opts.snapshot} (${cols}x${rows}, track=${race.track.id}, kmh=${race.getDisplayKmh()})`);
}

function runInteractive(opts) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error('NitroSH needs an interactive terminal (TTY). Try --help, --benchmark, or --snapshot.');
    process.exit(1);
  }

  const truecolor = supportsTruecolor();
  const getTermSize = () => ({
    cols: opts.cols || process.stdout.columns || 80,
    rows: opts.rows || process.stdout.rows || 24,
  });

  let { cols, rows } = getTermSize();
  const canvas = new PixelCanvas(cols, Math.max(2, (rows - getHudRowCount(rows)) * 2));
  const presenter = new NitroPresenter(cols, rows, { truecolor });
  const inputCtrl = new InputController({ autoGas: !opts.manualGas });

  const findIndex = (arr, id, fallback = 0) => {
    const idx = arr.findIndex((item) => item.id === id);
    return idx >= 0 ? idx : fallback;
  };

  const menu = {
    cursor: 6, // Default focus on START so hitting Enter immediately launches
    gpMode: opts.gp,
    trackIndex: findIndex(TRACKS, opts.track, 0),
    carIndex: findIndex(PLAYER_CARS, opts.car, 0),
    diffIndex: findIndex(DIFFICULTIES, opts.difficulty, 1),
    manualGearbox: opts.manual,
    autoGas: !opts.manualGas,
  };

  let screen = opts.track || opts.demo || opts.gp ? 'racing' : 'menu';
  let paused = false;
  let gpState = null;
  let gpAwarded = false;
  let race = null;
  let seedCounter = opts.seed ?? Math.floor(Date.now() % 100000);
  let simTime = 0;

  const makeRace = ({ autopilot = false, skipCountdown = false } = {}) => {
    const track = TRACKS[menu.trackIndex];
    const car = PLAYER_CARS[menu.carIndex];
    const diff = DIFFICULTIES[menu.diffIndex];
    const r = new RaceSession({
      trackId: track.id,
      carId: car.id,
      difficultyId: diff.id,
      seed: seedCounter++,
      manualGearbox: menu.manualGearbox,
      autopilot,
      skipCountdown,
    });
    const hudRows = getHudRowCount(rows);
    r.canvasWidth = cols;
    r.canvasHeight = Math.max(2, (rows - hudRows) * 2);
    return r;
  };

  const startRace = ({ newGp = false } = {}) => {
    if (menu.gpMode && (newGp || !gpState)) {
      gpState = { raceIndex: 0, playerPoints: 0, hasNext: true };
      menu.trackIndex = 0;
    } else if (!menu.gpMode) {
      gpState = null;
    }
    gpAwarded = false;
    paused = false;
    inputCtrl.autoGas = menu.autoGas;
    inputCtrl.resetTimers();
    race = makeRace({ autopilot: opts.demo, skipCountdown: false });
    screen = 'racing';
    presenter.invalidate();
  };

  if (screen === 'menu') {
    // Live background autopilot race on the Title / Garage screen
    race = makeRace({ autopilot: true, skipCountdown: true });
  } else {
    startRace({ newGp: menu.gpMode });
  }

  let running = true;
  let timer = null;
  let lastNow = performance.now();

  const handleMenuKey = (key) => {
    const name = key.name;
    const ch = (key.ch || '').toLowerCase();
    const totalRows = 7;

    if (name === 'ctrl+c' || name === 'escape' || ch === 'q') {
      session.stop(0);
      return;
    }
    if (name === 'up' || ch === 'k' || ch === 'w') {
      menu.cursor = (menu.cursor - 1 + totalRows) % totalRows;
      return;
    }
    if (name === 'down' || ch === 'j' || ch === 's') {
      menu.cursor = (menu.cursor + 1) % totalRows;
      return;
    }

    const dir = name === 'right' || ch === 'd' || ch === 'l' ? 1 : name === 'left' || ch === 'a' || ch === 'h' ? -1 : 0;
    if (dir !== 0) {
      switch (menu.cursor) {
        case 0:
          menu.gpMode = !menu.gpMode;
          break;
        case 1:
          menu.trackIndex = (menu.trackIndex + dir + TRACKS.length) % TRACKS.length;
          race = makeRace({ autopilot: true, skipCountdown: true });
          break;
        case 2:
          menu.carIndex = (menu.carIndex + dir + PLAYER_CARS.length) % PLAYER_CARS.length;
          if (race) race.car = PLAYER_CARS[menu.carIndex];
          break;
        case 3:
          menu.diffIndex = (menu.diffIndex + dir + DIFFICULTIES.length) % DIFFICULTIES.length;
          break;
        case 4:
          menu.manualGearbox = !menu.manualGearbox;
          break;
        case 5:
          menu.autoGas = !menu.autoGas;
          inputCtrl.autoGas = menu.autoGas;
          break;
      }
      return;
    }

    if (name === 'enter' || name === 'space') {
      if (menu.cursor === 6 || name === 'enter') {
        startRace({ newGp: menu.gpMode });
      }
    }
  };

  let session;
  session = createTerminalSession({
    onResize: () => {
      const sz = getTermSize();
      cols = sz.cols;
      rows = sz.rows;
      const hudRows = getHudRowCount(rows);
      canvas.resize(cols, Math.max(2, (rows - hudRows) * 2));
      presenter.resize(cols, rows);
      if (race) {
        race.canvasWidth = canvas.width;
        race.canvasHeight = canvas.height;
      }
    },
    onCleanup: () => {
      running = false;
      if (timer) clearTimeout(timer);
    },
    onKey: (key) => {
      const name = key.name;
      const ch = (key.ch || '').toLowerCase();

      if (screen === 'menu') {
        handleMenuKey(key);
        return;
      }

      if (name === 'ctrl+c' || name === 'escape' || ch === 'q') {
        session.stop(0);
        return;
      }

      if (paused) {
        if (ch === 'p' || name === 'space' || name === 'enter') {
          paused = false;
          presenter.invalidate();
        } else if (ch === 'r') {
          startRace({ newGp: false });
        } else if (ch === 'm') {
          paused = false;
          screen = 'menu';
          race = makeRace({ autopilot: true, skipCountdown: true });
          presenter.invalidate();
        }
        return;
      }

      if (race.state === 'finished') {
        if (name === 'enter') {
          if (gpState && gpState.hasNext) {
            gpState.raceIndex++;
            menu.trackIndex = gpState.raceIndex;
            startRace({ newGp: false });
          } else {
            startRace({ newGp: menu.gpMode });
          }
        } else if (ch === 'm') {
          screen = 'menu';
          race = makeRace({ autopilot: true, skipCountdown: true });
          presenter.invalidate();
        } else if (ch === 'r') {
          startRace({ newGp: false });
        }
        return;
      }

      inputCtrl.handleKey(key);
    },
  });

  session.start();
  const frameBudgetMs = 1000 / opts.fps;

  function tick() {
    if (!running) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    simTime += dt;

    if (cols < 60 || rows < 18) {
      const smallOut = presenter.present(canvas, [], buildTooSmallOverlay(cols, rows));
      session.write(smallOut);
      timer = setTimeout(tick, 100);
      return;
    }

    const hudRows = getHudRowCount(rows);
    const viewRows = Math.max(1, rows - hudRows);
    const viewH = viewRows * 2;
    if (canvas.width !== cols || canvas.height !== viewH) {
      canvas.resize(cols, viewH);
      race.canvasWidth = cols;
      race.canvasHeight = viewH;
    }

    if (screen === 'menu') {
      race.step(dt);
      renderRaceView(canvas, race, simTime);
      const overlays = buildMenuOverlays(menu, cols, rows);
      const out = presenter.present(canvas, [], overlays);
      session.write(out);
    } else {
      if (!paused) {
        const sampled = inputCtrl.sample(dt);
        if (sampled.pause) {
          paused = true;
        } else if (sampled.restart) {
          startRace({ newGp: false });
        } else {
          if (sampled.toggleAutoGas) {
            menu.autoGas = inputCtrl.autoGas;
            race.setAlert(inputCtrl.autoGas ? 'AUTO-THROTTLE ON' : 'MANUAL THROTTLE', [255, 224, 96], 1.3);
          }
          race.step(dt, sampled);
          if (race.state === 'finished' && gpState && !gpAwarded) {
            gpAwarded = true;
            const pts = GP_POINTS[race.finalPosition - 1] || 0;
            gpState.playerPoints += pts;
            gpState.hasNext = gpState.raceIndex + 1 < TRACKS.length;
          }
        }
      }

      renderRaceView(canvas, race, simTime);
      const hudLines = buildHudLines(race, cols, rows, {
        truecolor,
        autoGas: inputCtrl.autoGas,
        timeSec: simTime,
      });

      let overlays = [];
      if (paused) {
        overlays = buildPauseOverlays(cols, viewRows);
      } else if (race.state === 'countdown') {
        overlays = buildCountdownOverlays(race, cols, viewRows);
      } else if (race.state === 'finished') {
        overlays = buildFinishOverlays(race, cols, viewRows, gpState);
      }

      session.write(presenter.present(canvas, hudLines, overlays));
    }

    const elapsed = performance.now() - now;
    timer = setTimeout(tick, Math.max(1, Math.round(frameBudgetMs - elapsed)));
  }

  tick();
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  printHelp();
} else if (opts.benchmark > 0) {
  runBenchmark(opts);
} else if (opts.snapshot) {
  runSnapshot(opts);
} else {
  runInteractive(opts);
}

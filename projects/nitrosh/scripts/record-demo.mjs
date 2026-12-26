#!/usr/bin/env node
// Headless asciicast v2 generator for NitroSH demo video & GIF.
// Usage: node scripts/record-demo.mjs out.cast
import { createAsciicastWriter } from '../../../shared/asciicast.mjs';
import { PixelCanvas } from '../src/engine/canvas.mjs';
import { NitroPresenter } from '../src/engine/presenter.mjs';
import { renderRaceView } from '../src/engine/renderer.mjs';
import { RaceSession } from '../src/game/race.mjs';
import { buildHudLines, getHudRowCount } from '../src/ui/hud.mjs';

const COLS = 100;
const ROWS = 30;
const FPS = 20;
const TOTAL_FRAMES = 200; // 10.0 seconds (6s Sunset Coast + 4s Neon Tokyo)
const SWITCH_FRAME = 120;
const outPath = process.argv[2] || '/tmp/nitrosh-demo.cast';

const hudRows = getHudRowCount(ROWS);
const viewH = (ROWS - hudRows) * 2;

function createDemoRace({ trackId, carId, seed }) {
  const r = new RaceSession({
    trackId,
    carId,
    difficultyId: 'pro',
    seed,
    autopilot: true,
    skipCountdown: true,
  });
  r.canvasWidth = COLS;
  r.canvasHeight = viewH;
  return r;
}

let race = createDemoRace({ trackId: 'coast', carId: 'crimson', seed: 42 });
const canvas = new PixelCanvas(COLS, viewH);
const presenter = new NitroPresenter(COLS, ROWS, { truecolor: true });
const writer = createAsciicastWriter(outPath, { cols: COLS, rows: ROWS });

writer.writeFrame(0, '\x1b[?25l\x1b[2J\x1b[H');

const dt = 1 / FPS;
for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
  if (frame === SWITCH_FRAME) {
    race = createDemoRace({ trackId: 'tokyo', carId: 'violet', seed: 77 });
    presenter.invalidate();
  }
  const t = frame * dt;
  race.step(dt);
  renderRaceView(canvas, race, t);
  const hud = buildHudLines(race, COLS, ROWS, { truecolor: true, autoGas: true, timeSec: t });
  writer.writeFrame(t, presenter.present(canvas, hud, [], { syncOutput: true }));
}

writer.writeFrame(TOTAL_FRAMES * dt, '\x1b[0m\x1b[?25h');
await writer.close();
console.log(`Recorded ${TOTAL_FRAMES} frames (${(TOTAL_FRAMES * dt).toFixed(1)}s @ ${FPS} FPS, ${COLS}x${ROWS}) -> ${outPath}`);

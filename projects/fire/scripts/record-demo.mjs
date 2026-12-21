#!/usr/bin/env node
// Headless asciicast v2 generator for CLI Fire demo GIF.
// Usage: node scripts/record-demo.mjs out.cast
import { createAsciicastWriter } from '../../../shared/asciicast.mjs';
import { FireSimulation } from '../src/fire.mjs';

const COLS = 80;
const ROWS = 28;
const FPS = 20;
const TOTAL_FRAMES = 120; // 6.0 seconds
const outPath = process.argv[2] || '/tmp/cli-fire-demo.cast';

const sim = new FireSimulation(COLS, ROWS, { seed: 42, intensity: 36, wind: 0 });
const writer = createAsciicastWriter(outPath, { cols: COLS, rows: ROWS });
writer.writeFrame(0, '\x1b[?25l\x1b[2J\x1b[H');

for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
  if (frame === 45) sim.setWind(1);
  if (frame === 80) sim.setWind(0);

  sim.step();
  writer.writeFrame(frame / FPS, sim.render({ truecolor: true, syncOutput: true }));
}

writer.writeFrame(TOTAL_FRAMES / FPS, '\x1b[0m\x1b[?25h');
await writer.close();
console.log(`Recorded ${TOTAL_FRAMES} frames (${(TOTAL_FRAMES / FPS).toFixed(1)}s @ ${FPS} FPS, ${COLS}x${ROWS}) -> ${outPath}`);

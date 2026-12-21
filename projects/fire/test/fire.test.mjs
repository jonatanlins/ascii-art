import assert from 'node:assert/strict';
import {
  HALF_LOWER,
  HALF_UPPER,
  SYNC_END,
  SYNC_START,
} from '../../../shared/ansi.mjs';
import { FIRE_PALETTE, FireSimulation, MAX_INTENSITY } from '../src/fire.mjs';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('Running CLI Fire verification suite...');

check('Palette has 37 RGB entries from dark ember to white', () => {
  assert.equal(FIRE_PALETTE.length, MAX_INTENSITY + 1);
  assert.deepEqual(FIRE_PALETTE[0], [7, 7, 7]);
  assert.deepEqual(FIRE_PALETTE[MAX_INTENSITY], [255, 255, 255]);
});

check('Source row initializes to requested intensity', () => {
  const sim = new FireSimulation(20, 10, { intensity: 30, seed: 1 });
  const bottomStart = (sim.height - 1) * sim.width;
  for (let x = 0; x < sim.width; x++) {
    assert.equal(sim.grid[bottomStart + x], 30);
  }
  assert.equal(sim.grid[0], 0);
});

check('Seeded propagation is deterministic and bounded within [0..36]', () => {
  const a = new FireSimulation(32, 16, { seed: 42 });
  const b = new FireSimulation(32, 16, { seed: 42 });
  for (let i = 0; i < 40; i++) {
    a.step();
    b.step();
  }
  assert.deepEqual(a.grid, b.grid);
  for (const val of a.grid) {
    assert.ok(val >= 0 && val <= MAX_INTENSITY);
  }
  assert.ok(a.grid.some((v, idx) => idx < (a.height - 1) * a.width && v > 0));
});

check('Setting intensity to 0 extinguishes flames after propagation', () => {
  const sim = new FireSimulation(20, 8, { seed: 7 });
  for (let i = 0; i < 30; i++) sim.step();
  sim.setIntensity(0);
  for (let i = 0; i < 40; i++) sim.step();
  assert.equal(sim.grid.reduce((sum, v) => sum + v, 0), 0);
});

check('Wind clamping and resize behavior', () => {
  const sim = new FireSimulation(16, 6, { seed: 3 });
  sim.setWind(99);
  assert.equal(sim.wind, 2);
  sim.setWind(-99);
  assert.equal(sim.wind, -2);
  sim.resize(40, 12);
  assert.equal(sim.width, 40);
  assert.equal(sim.height, 24);
  assert.equal(sim.grid[sim.grid.length - 1], MAX_INTENSITY);
});

check('Render supports TrueColor, 256-color fallback, half-blocks, and HUD footer', () => {
  const sim = new FireSimulation(40, 14, { seed: 12 });
  for (let i = 0; i < 25; i++) sim.step();

  const trueOut = sim.render({ truecolor: true, syncOutput: true, hudLine: 'CLI FIRE TEST' });
  assert.ok(trueOut.startsWith(SYNC_START));
  assert.ok(trueOut.endsWith(SYNC_END));
  assert.ok(trueOut.includes('\x1b[38;2;'));
  assert.ok(trueOut.includes(HALF_UPPER) || trueOut.includes(HALF_LOWER));
  assert.ok(trueOut.includes('CLI FIRE TEST'));

  const fallbackOut = sim.render({ truecolor: false, syncOutput: false });
  assert.ok(!fallbackOut.includes(SYNC_START));
  assert.ok(fallbackOut.includes('\x1b[38;5;'));
});

console.log(`All ${passed} fire checks passed.`);

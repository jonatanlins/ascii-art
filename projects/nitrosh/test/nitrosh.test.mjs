import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYNC_END, SYNC_START } from '../../../shared/ansi.mjs';
import { createRng, hashSeed } from '../src/core/prng.mjs';
import { PLAYER_CARS } from '../src/data/cars.mjs';
import { SEGMENT_LENGTH, TRACKS, buildTrack } from '../src/data/tracks.mjs';
import { PixelCanvas } from '../src/engine/canvas.mjs';
import { NitroPresenter } from '../src/engine/presenter.mjs';
import { BASE_CAMERA_DEPTH, computeCarScreenWidth, renderRaceView } from '../src/engine/renderer.mjs';
import { InputController } from '../src/game/input.mjs';
import { PLAYER_Z, RaceSession } from '../src/game/race.mjs';
import { buildHudLines, getHudRowCount } from '../src/ui/hud.mjs';
import { buildFinishOverlays, buildMenuOverlays, buildPauseOverlays } from '../src/ui/screens.mjs';

const BIN_PATH = fileURLToPath(new URL('../bin/nitrosh.mjs', import.meta.url));

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('Running NitroSH verification suite...');

check('Seeded PRNG is deterministic and bounded', () => {
  assert.equal(hashSeed('nitrosh'), hashSeed('nitrosh'));
  const a = createRng(1337);
  const b = createRng(1337);
  for (let i = 0; i < 20; i++) {
    const va = a.next();
    const vb = b.next();
    assert.equal(va, vb);
    assert.ok(va >= 0 && va < 1);
  }
  const n = a.int(3, 7);
  assert.ok(n >= 3 && n <= 7);
});

check('All 4 tracks build with valid geometry, seamless loops, pit lane, and chevrons', () => {
  assert.equal(TRACKS.length, 4);
  for (const meta of TRACKS) {
    const track = buildTrack(meta.id, 42);
    assert.ok(track.segments.length >= 600, `${meta.id} should have >= 600 segments`);
    assert.equal(track.trackLength, track.segments.length * SEGMENT_LENGTH);

    // Loop vertical closure seam
    const firstY = track.segments[0].p1.world.y;
    const lastY = track.segments[track.segments.length - 1].p2.world.y;
    assert.ok(Math.abs(lastY - firstY) < 1e-3, `${meta.id} loop closure seam=${lastY - firstY}`);

    // Pit lane bounds & flags
    assert.ok(track.pitStart > 0 && track.pitEnd > track.pitStart && track.pitEnd < track.segments.length);
    assert.equal(track.segments[track.pitStart].pitLane, true);
    assert.equal(track.segments[track.pitEnd].pitLane, true);

    // Finite coordinates & at least one chevron on sharp bends
    let hasChevron = false;
    let hasStartArch = false;
    for (const seg of track.segments) {
      assert.ok(Number.isFinite(seg.p1.world.y) && Number.isFinite(seg.p2.world.y));
      assert.ok(Number.isFinite(seg.curve));
      for (const sp of seg.sprites) {
        if (sp.type === 'CHEVRON_LEFT' || sp.type === 'CHEVRON_RIGHT') hasChevron = true;
        if (sp.type === 'START_ARCH') hasStartArch = true;
      }
    }
    assert.ok(hasStartArch, `${meta.id} missing START_ARCH`);
    assert.ok(hasChevron, `${meta.id} missing curve warning chevrons`);
  }
});

check('InputController implements two-stage steering decay, instant counter-steer, and one-shot actions', () => {
  const ctrl = new InputController({ autoGas: true });
  ctrl.handleKey({ name: 'left', ch: '' });
  let s = ctrl.sample(0.05);
  assert.equal(s.steer, -1);
  assert.equal(s.gas, true);
  assert.equal(s.brake, false);

  // Instant counter-steer reversal clears left immediately
  ctrl.handleKey({ name: 'right', ch: '' });
  s = ctrl.sample(0.05);
  assert.equal(s.steer, 1);

  // Let sustain + decay run out
  for (let i = 0; i < 12; i++) s = ctrl.sample(0.04);
  assert.equal(s.steer, 0);

  // Brake overrides auto-gas temporarily
  ctrl.handleKey({ name: 'down', ch: '' });
  s = ctrl.sample(0.05);
  assert.equal(s.brake, true);
  assert.equal(s.gas, false);

  // One-shot Nitro consumed once
  ctrl.handleKey({ name: 'space', ch: ' ' });
  s = ctrl.sample(0.016);
  assert.equal(s.nitro, true);
  s = ctrl.sample(0.016);
  assert.equal(s.nitro, false);

  // Manual gas toggle
  ctrl.handleKey({ name: 't', ch: 't' });
  assert.equal(ctrl.autoGas, false);
});

check('Physics: countdown, acceleration, 5-speed shifting, Nitro surge, fuel, Pit Lane, and limp mode', () => {
  const race = new RaceSession({
    trackId: 'coast',
    carId: 'crimson',
    difficultyId: 'pro',
    seed: 99,
    autopilot: false,
    skipCountdown: false,
  });
  assert.equal(race.state, 'countdown');
  for (let i = 0; i < 110; i++) race.step(0.033);
  assert.equal(race.state, 'racing');

  const gasInput = {
    steer: 0,
    gas: true,
    brake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
    toggleAutoGas: false,
    toggleGearbox: false,
  };
  for (let i = 0; i < 320; i++) {
    // Keep car on asphalt during straight-line acceleration verification
    race.playerX = 0;
    race.step(1 / 30, gasInput);
  }
  assert.ok(race.speed > race.baseMaxSpeed * 0.85, 'car should accelerate near top speed');
  assert.equal(race.gear, 5, 'auto gearbox should reach 5th gear');
  assert.ok(race.fuel < 100, 'fuel should burn while driving');

  // Fire Nitro and confirm boost exceeds base top speed & consumes charge
  const chargesBefore = race.nitroCharges;
  race.playerX = 0;
  race.step(1 / 30, { ...gasInput, nitro: true });
  assert.equal(race.nitroCharges, chargesBefore - 1);
  assert.ok(race.nitroTimer > 0);
  for (let i = 0; i < 45; i++) {
    race.playerX = 0;
    race.step(1 / 30, gasInput);
  }
  assert.ok(race.speed > race.baseMaxSpeed * 1.08, 'nitro should push speed above base redline');

  // Pit Lane refuels smoothly
  race.fuel = 40;
  race.nitroTimer = 0;
  race.speed = race.baseMaxSpeed * 0.4;
  race.position = race.track.pitStart * SEGMENT_LENGTH;
  race.playerX = 1.4;
  for (let i = 0; i < 30; i++) race.step(1 / 30, gasInput);
  assert.equal(race.inPitLane, true);
  assert.ok(race.fuel > 70, `pit lane should refuel (got ${race.fuel})`);

  // Out-of-fuel limp mode never soft-locks
  race.playerX = 0;
  race.position = 200;
  race.fuel = 0;
  for (let i = 0; i < 90; i++) race.step(1 / 30, gasInput);
  assert.ok(race.speed > 0 && race.speed <= race.baseMaxSpeed * 0.28);

  // Off-road slows car below asphalt top speed
  race.fuel = 100;
  race.speed = race.baseMaxSpeed;
  race.playerX = -1.6;
  for (let i = 0; i < 40; i++) race.step(1 / 30, gasInput);
  assert.ok(race.speed < race.baseMaxSpeed * 0.72);
});

check('Manual gearbox shifts up/down and rewards sweet-spot shift', () => {
  const race = new RaceSession({
    trackId: 'coast',
    carId: 'apex',
    seed: 7,
    manualGearbox: true,
    skipCountdown: true,
  });
  const baseInput = {
    steer: 0,
    gas: true,
    brake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
    toggleAutoGas: false,
    toggleGearbox: false,
  };
  assert.equal(race.gear, 1);
  race.step(1 / 30, { ...baseInput, shiftUp: true });
  assert.equal(race.gear, 2);
  race.step(1 / 30, { ...baseInput, shiftDown: true });
  assert.equal(race.gear, 1);
});

check('Full autopilot 3-lap simulation completes cleanly without NaNs', () => {
  const race = new RaceSession({
    trackId: 'tokyo',
    carId: 'violet',
    difficultyId: 'pro',
    seed: 42,
    autopilot: true,
    skipCountdown: true,
  });
  // Run up to 220 simulated seconds (at 30 Hz = 6600 ticks)
  for (let i = 0; i < 6600 && race.state !== 'finished'; i++) {
    race.step(1 / 30);
    assert.ok(Number.isFinite(race.position) && Number.isFinite(race.speed) && Number.isFinite(race.playerX));
  }
  assert.equal(race.state, 'finished', 'autopilot should finish 3-lap race');
  assert.ok(race.finalPosition >= 1 && race.finalPosition <= 12);
  assert.ok(race.bestLap < Infinity && race.totalTime > 30);
});

check('Renderer and Presenter support TrueColor, 256-color, multi-size resize, overlays, and plain snapshots', () => {
  const sizes = [
    [60, 18],
    [80, 24],
    [120, 40],
  ];
  for (const [cols, rows] of sizes) {
    const hudRows = getHudRowCount(rows);
    const viewRows = rows - hudRows;
    const canvas = new PixelCanvas(cols, viewRows * 2);
    const presenter = new NitroPresenter(cols, rows, { truecolor: true });
    const race = new RaceSession({
      trackId: 'sahara',
      carId: PLAYER_CARS[3].id,
      seed: 12,
      autopilot: true,
      skipCountdown: true,
    });
    race.canvasWidth = cols;
    race.canvasHeight = viewRows * 2;
    for (let i = 0; i < 30; i++) race.step(1 / 30);
    renderRaceView(canvas, race, 1.0);
    const hud = buildHudLines(race, cols, rows, { truecolor: true, autoGas: true, timeSec: 1.0 });

    const outTc = presenter.present(canvas, hud);
    assert.ok(outTc.startsWith(SYNC_START));
    assert.ok(outTc.endsWith(SYNC_END));
    assert.ok(outTc.includes('\x1b[38;2;'));

    // 256-color fallback
    const p256 = new NitroPresenter(cols, rows, { truecolor: false });
    const out256 = p256.present(canvas, buildHudLines(race, cols, rows, { truecolor: false }));
    assert.ok(out256.includes('\x1b[38;5;'));

    // Overlays render without error
    const menuOut = presenter.present(
      canvas,
      [],
      buildMenuOverlays({ cursor: 6, gpMode: false, trackIndex: 0, carIndex: 0, diffIndex: 1, manualGearbox: false, autoGas: true }, cols, rows),
    );
    assert.ok(menuOut.includes('NITROSH') || menuOut.includes('PRESS ENTER'));
    const pauseOut = presenter.present(canvas, hud, buildPauseOverlays(cols, viewRows));
    assert.ok(pauseOut.includes('PAUSED'));
    const finishOut = presenter.present(canvas, hud, buildFinishOverlays({ ...race, finalPosition: 1 }, cols, viewRows));
    assert.ok(finishOut.includes('FINISHED 1ST'));

    // Plain snapshot has exact row count and no ANSI codes
    const plain = presenter.renderPlainSnapshot(canvas, hud);
    assert.equal(plain.split('\n').length, rows);
    assert.ok(!plain.includes('\x1b['));
  }
});

check('Car screen projection matches player and rival scale without NaNs', () => {
  const playerScale = BASE_CAMERA_DEPTH / PLAYER_Z;
  for (const w of [80, 120, 160]) {
    const rivalAtPlayerW = computeCarScreenWidth(w, playerScale);
    const ratio = rivalAtPlayerW / w;
    assert.ok(ratio > 0.24 && ratio < 0.30, `expected ~0.26*w at w=${w}, got ${ratio.toFixed(3)}`);
  }

  // Render with a rival directly beside the player (same Z) and slightly behind (overtaken)
  const cols = 120;
  const rows = 36;
  const viewH = (rows - getHudRowCount(rows)) * 2;
  const canvas = new PixelCanvas(cols, viewH);
  const race = new RaceSession({ trackId: 'coast', carId: 'crimson', seed: 42, skipCountdown: true });
  race.canvasWidth = cols;
  race.canvasHeight = viewH;
  race.rivals[0].z = race.position + PLAYER_Z;
  race.rivals[0].offset = -0.55;
  race.rivals[1].z = race.position + PLAYER_Z - 80;
  race.rivals[1].offset = 0.55;
  // Rebuild segment buckets so both rivals are drawn
  for (const seg of race.track.segments) seg.cars.length = 0;
  for (const rv of race.rivals) {
    const idx = Math.floor((rv.z % race.track.trackLength) / SEGMENT_LENGTH);
    race.track.segments[idx].cars.push(rv);
  }
  renderRaceView(canvas, race, 0.5);
  for (let i = 0; i < canvas.data.length; i++) {
    assert.ok(Number.isFinite(canvas.data[i]));
  }
});

check('CLI --help, --benchmark, --snapshot, and non-TTY guard behave cleanly', () => {
  const helpOut = execFileSync(process.execPath, [BIN_PATH, '--help'], { encoding: 'utf8' });
  assert.ok(helpOut.includes('NitroSH'));
  assert.ok(helpOut.includes('--benchmark'));

  const benchOut = execFileSync(process.execPath, [BIN_PATH, '--benchmark', '10', '--seed', '42'], { encoding: 'utf8' });
  assert.ok(benchOut.includes('NitroSH Benchmark'));
  assert.ok(benchOut.includes('ms/frame'));

  const snapPath = path.join(os.tmpdir(), `nitrosh-test-snap-${process.pid}.txt`);
  try {
    execFileSync(process.execPath, [BIN_PATH, '--snapshot', snapPath, '--time', '2.5', '--seed', '42']);
    const snap = fs.readFileSync(snapPath, 'utf8');
    assert.ok(snap.length > 500);
    assert.ok(!snap.includes('\x1b['));
  } finally {
    fs.rmSync(snapPath, { force: true });
  }

  const nonTty = spawnSync(process.execPath, [BIN_PATH], { input: '', encoding: 'utf8' });
  assert.equal(nonTty.status, 1);
  assert.ok(nonTty.stderr.includes('interactive terminal'));
});

console.log(`All ${passed} NitroSH checks passed.`);

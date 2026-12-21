import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ALT_SCREEN_ENTER,
  ALT_SCREEN_EXIT,
  BG_DEFAULT,
  CLEAR_LINE,
  CURSOR_HIDE,
  CURSOR_SHOW,
  HALF_LOWER,
  HALF_UPPER,
  RESET,
  SYNC_END,
  SYNC_START,
  bgColor,
  bgRgb,
  fgColor,
  fgRgb,
  moveTo,
  renderHalfBlockGrid,
  rgbTo256,
  stripSyncOutput,
  supportsTruecolor,
} from '../ansi.mjs';
import { createAsciicastWriter, writeAsciicast } from '../asciicast.mjs';
import { createTerminalSession, parseInputChunk } from '../terminal.mjs';

let passed = 0;
async function check(name, fn) {
  await fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('Running shared verification suite...');

await check('ANSI helpers and TrueColor detection', () => {
  assert.equal(supportsTruecolor({ COLORTERM: 'truecolor' }), true);
  assert.equal(supportsTruecolor({ COLORTERM: '24bit' }), true);
  assert.equal(supportsTruecolor({ COLORTERM: '' }), false);
  assert.equal(supportsTruecolor({}), false);

  assert.equal(moveTo(4, 12), '\x1b[4;12H');
  assert.equal(fgRgb(10, 20, 30), '\x1b[38;2;10;20;30m');
  assert.equal(bgRgb(40, 50, 60), '\x1b[48;2;40;50;60m');
  assert.equal(rgbTo256(0, 0, 0), 16);
  assert.equal(rgbTo256(255, 255, 255), 231);
  assert.equal(fgColor([255, 0, 0], true), '\x1b[38;2;255;0;0m');
  assert.equal(bgColor([0, 0, 255], false), '\x1b[48;5;21m');
  assert.equal(stripSyncOutput(`${SYNC_START}hi${SYNC_END}`), 'hi');
});

await check('renderHalfBlockGrid handles all pixel combos, dedup, 256-color, and footer', () => {
  const pixels = [
    [[255, 0, 0], [255, 0, 0], [0, 255, 0], null], // row 0 (top)
    [[0, 0, 255], [0, 0, 255], null, [255, 255, 0]], // row 1 (bot)
  ];
  const out = renderHalfBlockGrid({
    cols: 4,
    rows: 2,
    getPixel: (x, y) => pixels[y]?.[x] ?? null,
    truecolor: true,
    syncOutput: true,
    footerLine: 'HELP',
  });
  assert.ok(out.startsWith(SYNC_START));
  assert.ok(out.endsWith(SYNC_END));
  assert.ok(out.includes(HALF_UPPER));
  assert.ok(out.includes(HALF_LOWER));
  assert.ok(out.includes(CLEAR_LINE + 'HELP'));
  // Run-length deduplication: two identical columns emit ▀ twice after one style prefix
  assert.ok(out.includes(`${fgRgb(255, 0, 0)}${bgRgb(0, 0, 255)}${HALF_UPPER}${HALF_UPPER}`));

  // Top-only & bot-only use BG_DEFAULT
  const noFooter = renderHalfBlockGrid({
    cols: 4,
    rows: 1,
    getPixel: (x, y) => pixels[y]?.[x] ?? null,
    truecolor: false,
    syncOutput: false,
  });
  assert.ok(!noFooter.includes(SYNC_START));
  assert.ok(noFooter.includes(BG_DEFAULT));
  assert.ok(noFooter.includes('\x1b[38;5;'));
  assert.ok(noFooter.includes('\x1b[48;5;'));

  // Empty grid emits spaces
  const empty = renderHalfBlockGrid({
    cols: 2,
    rows: 1,
    getPixel: () => null,
    syncOutput: false,
  });
  assert.ok(empty.includes(`${RESET}  ${RESET}`));
});

await check('parseInputChunk parses arrows, controls, and multi-key bursts', () => {
  const keys = parseInputChunk('rU\x1b[A\x1b[B\x1b[C\x1b[D \x7f\r\x03\x1b[15~\x1b');
  assert.deepEqual(
    keys.map((k) => k.name),
    ['r', 'U', 'up', 'down', 'right', 'left', 'space', 'backspace', 'enter', 'ctrl+c', 'escape'],
  );
});

await check('createTerminalSession lifecycle, resize, input, and idempotent cleanup', async () => {
  const stdin = new EventEmitter();
  stdin.isTTY = true;
  let rawMode = null;
  let paused = false;
  stdin.setRawMode = (v) => { rawMode = v; };
  stdin.resume = () => { paused = false; };
  stdin.pause = () => { paused = true; };
  stdin.setEncoding = () => {};

  const stdout = new EventEmitter();
  stdout.columns = 90;
  stdout.rows = 30;
  const written = [];
  stdout.write = (s) => written.push(s);

  const receivedKeys = [];
  const resizes = [];
  let cleanupCalls = 0;

  const session = createTerminalSession({
    stdin,
    stdout,
    handleSignals: false,
    escDebounceMs: 10,
    onKey: (k) => receivedKeys.push(k.name),
    onResize: (sz) => resizes.push(sz),
    onCleanup: () => { cleanupCalls++; },
  });

  session.start();
  assert.equal(rawMode, true);
  assert.ok(written.join('').includes(ALT_SCREEN_ENTER));
  assert.ok(written.join('').includes(CURSOR_HIDE));
  assert.deepEqual(session.getSize(), { cols: 90, rows: 30 });

  stdout.columns = 100;
  stdout.rows = 40;
  stdout.emit('resize');
  assert.deepEqual(resizes, [{ cols: 100, rows: 40 }]);

  stdin.emit('data', 'q\x1b[A');
  assert.deepEqual(receivedKeys, ['q', 'up']);

  stdin.emit('data', '\x1b');
  await new Promise((r) => setTimeout(r, 25));
  assert.deepEqual(receivedKeys, ['q', 'up', 'escape']);

  session.cleanup();
  session.cleanup(); // idempotent
  assert.equal(cleanupCalls, 1);
  assert.equal(rawMode, false);
  assert.equal(paused, true);
  assert.equal(stdin.listenerCount('data'), 0);
  assert.equal(stdout.listenerCount('resize'), 0);
  const allOut = written.join('');
  assert.ok(allOut.includes(CURSOR_SHOW));
  assert.ok(allOut.includes(ALT_SCREEN_EXIT));
});

await check('createAsciicastWriter and writeAsciicast write valid v2 JSONL without sync markers', async () => {
  const tmpDir = os.tmpdir();
  const streamPath = path.join(tmpDir, `ascii-art-test-stream-${process.pid}.cast`);
  const syncPath = path.join(tmpDir, `ascii-art-test-sync-${process.pid}.cast`);

  try {
    const writer = createAsciicastWriter(streamPath, { cols: 80, rows: 24 });
    writer.writeFrame(0, `${SYNC_START}frame0${SYNC_END}`);
    writer.writeFrame(0.05, 'frame1');
    await writer.close();

    const streamLines = fs.readFileSync(streamPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(streamLines[0].version, 2);
    assert.equal(streamLines[0].width, 80);
    assert.equal(streamLines[0].height, 24);
    assert.deepEqual(streamLines[1], [0, 'o', 'frame0']);
    assert.deepEqual(streamLines[2], [0.05, 'o', 'frame1']);

    writeAsciicast(syncPath, {
      cols: 60,
      rows: 20,
      frames: [[0, `${SYNC_START}abc${SYNC_END}`]],
    });
    const syncLines = fs.readFileSync(syncPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(syncLines[0].version, 2);
    assert.deepEqual(syncLines[1], [0, 'o', 'abc']);
  } finally {
    fs.rmSync(streamPath, { force: true });
    fs.rmSync(syncPath, { force: true });
  }
});

console.log(`All ${passed} shared checks passed.`);

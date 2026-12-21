// Headless asciicast v2 generator: drives Cube + Renderer with a scripted
// scramble/solve sequence (no TTY needed). Usage: node scripts/record-demo.mjs out.cast
import { writeAsciicast } from '../../../shared/asciicast.mjs';
import { Cube } from '../src/cube.js';
import { Renderer } from '../src/render.js';

const COLS = 64, ROWS = 31, FPS = 24;
const out = process.argv[2] || '/tmp/cli-rubiks-cube.cast';
const cube = new Cube();
const r = new Renderer();
r.resize(COLS, ROWS);

const EASE = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const HELP = ' u d l r f b turn | arrows view | space scramble | q quit';
const frames = [[0, '\x1b[?1049h\x1b[?25l\x1b[2J']];
let time = 0;
const view = { yaw: -Math.PI / 6, pitch: Math.PI / 7 };

function frame(anim) {
  frames.push([time, (r.draw(cube, view, anim), r.toAnsi(true, HELP))]);
  time += 1 / FPS;
}
const hold = (s) => { for (let i = 0; i < s * FPS; i++) { view.yaw += 0.012; frame(null); } };
function play(moves, ms) {
  for (const m of moves) {
    const face = m.replace("'", ''), dir = m.endsWith("'") ? -1 : 1;
    const n = Math.max(2, Math.round(ms / 1000 * FPS));
    for (let i = 1; i < n; i++) {
      view.yaw += 0.012;
      frame({ face, matrix: Cube.turnMatrix(face, dir, EASE(i / n)) });
    }
    cube.turn(face, dir);
    view.yaw += 0.012;
    frame(null);
  }
}
const inverse = (seq) => [...seq].reverse().map((m) => (m.endsWith("'") ? m[0] : m + "'"));

const scramble = "R U R' U' F' L D B R' U2".split(' ').flatMap((m) => (m.endsWith('2') ? [m[0], m[0]] : [m]));
hold(1.5);
play(scramble, 130);
hold(1);
play(inverse(scramble), 130);
hold(2.5);

writeAsciicast(out, { cols: COLS, rows: ROWS, frames });
console.log(`wrote ${out}: ${frames.length} frames, ${time.toFixed(1)}s`);

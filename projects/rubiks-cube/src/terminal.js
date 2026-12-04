import { Cube } from './cube.js';
import { Renderer } from './render.js';

const HELP = ' u d l r f b: turn (Shift = reverse) | arrows: rotate view | space: scramble | backspace: reset | q: quit';
const FACE_KEYS = 'UDLRFB';
const EASE = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function run() {
  const { stdin, stdout } = process;
  if (!stdout.isTTY || !stdin.isTTY) {
    console.error('rubiks: this program needs an interactive terminal.');
    process.exit(1);
  }
  const truecolor = /truecolor|24bit/i.test(process.env.COLORTERM || '');
  const cube = new Cube();
  const renderer = new Renderer();
  const view = { yaw: -Math.PI / 6, pitch: Math.PI / 7 };
  const queue = [];
  let current = null; // {face, dir, start, duration}
  let dirty = true;

  const fit = () => { renderer.resize(stdout.columns, stdout.rows); dirty = true; };
  fit();
  stdout.on('resize', fit);

  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    stdout.write('\x1b[0m\x1b[?25h\x1b[?1049l');
    if (stdin.isTTY) stdin.setRawMode(false);
  };
  const quit = (code = 0) => { clearInterval(timer); restore(); process.exit(code); };
  process.on('exit', restore);
  process.on('SIGINT', () => quit());
  process.on('SIGTERM', () => quit());
  process.on('uncaughtException', (e) => { restore(); console.error(e); process.exit(1); });

  stdout.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');

  const scramble = () => {
    let prev = '';
    for (let i = 0; i < 20; i++) {
      let f;
      do { f = FACE_KEYS[Math.floor(Math.random() * 6)]; } while (f === prev);
      prev = f;
      queue.push({ face: f, dir: Math.random() < 0.5 ? 1 : -1 });
    }
  };

  stdin.on('data', (s) => {
    const step = 0.12;
    if (s === '\x03' || s === 'q' || s === 'Q') return quit();
    if (s === '\x1b[A') view.pitch = Math.min(1.5, view.pitch + step);
    else if (s === '\x1b[B') view.pitch = Math.max(-1.5, view.pitch - step);
    else if (s === '\x1b[C') view.yaw -= step;
    else if (s === '\x1b[D') view.yaw += step;
    else if (s === ' ') scramble();
    else if (s === '\x7f' || s === '\b') { queue.length = 0; current = null; cube.reset(); }
    else if (s.length === 1 && FACE_KEYS.includes(s.toUpperCase()))
      queue.push({ face: s.toUpperCase(), dir: s === s.toUpperCase() ? -1 : 1 });
    dirty = true;
  });

  const timer = setInterval(() => {
    const now = performance.now();
    if (!current && queue.length) {
      const m = queue.shift();
      current = { ...m, start: now, duration: queue.length > 2 ? 70 : 200 };
    }
    let anim = null;
    if (current) {
      const t = Math.min(1, (now - current.start) / current.duration);
      if (t >= 1) { cube.turn(current.face, current.dir); current = null; }
      else anim = { face: current.face, matrix: Cube.turnMatrix(current.face, current.dir, EASE(t)) };
      dirty = true;
    }
    if (!dirty) return;
    dirty = false;
    renderer.draw(cube, view, anim);
    stdout.write(renderer.toAnsi(truecolor, cube.isSolved() && !current ? HELP + '  [solved]' : HELP));
  }, 33);
}

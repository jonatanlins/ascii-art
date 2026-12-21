import { supportsTruecolor } from '../../../shared/ansi.mjs';
import { createTerminalSession } from '../../../shared/terminal.mjs';
import { Cube } from './cube.js';
import { Renderer } from './render.js';

const HELP = ' u d l r f b: turn (Shift = reverse) | arrows: rotate view | space: scramble | backspace: reset | q/esc: quit';
const FACE_KEYS = 'UDLRFB';
const EASE = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function run() {
  const { stdin, stdout } = process;
  if (!stdout.isTTY || !stdin.isTTY) {
    console.error('rubiks: this program needs an interactive terminal.');
    process.exit(1);
  }
  const truecolor = supportsTruecolor();
  const cube = new Cube();
  const renderer = new Renderer();
  const view = { yaw: -Math.PI / 6, pitch: Math.PI / 7 };
  const queue = [];
  let current = null; // {face, dir, start, duration}
  let dirty = true;
  let timer = null;

  const scramble = () => {
    let prev = '';
    for (let i = 0; i < 20; i++) {
      let f;
      do { f = FACE_KEYS[Math.floor(Math.random() * 6)]; } while (f === prev);
      prev = f;
      queue.push({ face: f, dir: Math.random() < 0.5 ? 1 : -1 });
    }
  };

  let session;
  session = createTerminalSession({
    stdin,
    stdout,
    onResize: ({ cols, rows }) => {
      renderer.resize(cols, rows);
      dirty = true;
    },
    onCleanup: () => {
      if (timer) clearInterval(timer);
    },
    onKey: (key) => {
      const step = 0.12;
      if (key.name === 'ctrl+c' || key.name === 'escape' || key.name === 'q' || key.name === 'Q') {
        session.stop(0);
        return;
      }
      if (key.name === 'up') view.pitch = Math.min(1.5, view.pitch + step);
      else if (key.name === 'down') view.pitch = Math.max(-1.5, view.pitch - step);
      else if (key.name === 'right') view.yaw -= step;
      else if (key.name === 'left') view.yaw += step;
      else if (key.name === 'space') scramble();
      else if (key.name === 'backspace') {
        queue.length = 0;
        current = null;
        cube.reset();
      } else if (key.ch.length === 1 && FACE_KEYS.includes(key.ch.toUpperCase())) {
        queue.push({ face: key.ch.toUpperCase(), dir: key.ch === key.ch.toUpperCase() ? -1 : 1 });
      }
      dirty = true;
    },
  });

  const initial = session.getSize();
  renderer.resize(initial.cols, initial.rows);
  session.start();

  timer = setInterval(() => {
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
    session.write(renderer.toAnsi(truecolor, cube.isSolved() && !current ? HELP + '  [solved]' : HELP));
  }, 33);
}

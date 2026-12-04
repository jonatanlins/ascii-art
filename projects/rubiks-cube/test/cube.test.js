import assert from 'node:assert/strict';
import { Cube } from '../src/cube.js';
import { Renderer } from '../src/render.js';

const c = new Cube();
assert(c.isSolved());
for (const f of 'UDLRFB') {
  c.turn(f, 1); assert(!c.isSolved());
  c.turn(f, -1); assert(c.isSolved(), f + ' inverse');
  for (let i = 0; i < 4; i++) c.turn(f, 1);
  assert(c.isSolved(), f + ' x4');
}
// (R U R' U') x6 returns to solved
for (let i = 0; i < 6; i++) { c.turn('R'); c.turn('U'); c.turn('R', -1); c.turn('U', -1); }
assert(c.isSolved(), 'sexy move x6');
// U clockwise: front-top-center sticker color goes to the left face
c.turn('U');
assert.equal(c.facelets('L').find((f) => f.pos[0] === -1 && f.pos[1] === 1 && f.pos[2] === 0).name, 'F');
c.reset();
const r = new Renderer(); r.resize(60, 30);
r.draw(c, { yaw: -0.5, pitch: 0.4 }, null);
assert(r.color.some((x) => x));
console.log('ok');

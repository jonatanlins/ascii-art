import { axisAngle, mulVec } from './math.js';

export const COLORS = {
  U: [255, 255, 255], D: [255, 213, 0], R: [196, 30, 58],
  L: [255, 88, 0], F: [0, 155, 72], B: [0, 70, 173],
};

// Outward axis for each face. A "clockwise" turn (viewed from outside the face)
// is a -90° right-handed rotation about that axis.
export const FACES = {
  U: { axis: [0, 1, 0], coord: 1 },
  D: { axis: [0, -1, 0], coord: 1 },
  R: { axis: [1, 0, 0], coord: 1 },
  L: { axis: [-1, 0, 0], coord: 1 },
  F: { axis: [0, 0, 1], coord: 1 },
  B: { axis: [0, 0, -1], coord: 1 },
};

const NORMAL_COLOR = [
  [[1, 0, 0], 'R'], [[-1, 0, 0], 'L'], [[0, 1, 0], 'U'],
  [[0, -1, 0], 'D'], [[0, 0, 1], 'F'], [[0, 0, -1], 'B'],
];

const snap = (v) => v.map((x) => Math.round(x) + 0);

export class Cube {
  constructor() { this.reset(); }

  reset() {
    this.cubies = [];
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue;
          const pos = [x, y, z];
          const faces = NORMAL_COLOR.map(([n, name]) => {
            const outer = n[0] * x + n[1] * y + n[2] * z === 1;
            return { n: [...n], color: outer ? COLORS[name] : null, name: outer ? name : null };
          });
          this.cubies.push({ pos, faces });
        }
  }

  /** Cubies belonging to the layer turned by `face`. */
  layer(face) {
    const { axis } = FACES[face];
    return this.cubies.filter((c) => c.pos[0] * axis[0] + c.pos[1] * axis[1] + c.pos[2] * axis[2] === 1);
  }

  /** Rotation matrix for a (possibly partial) turn. `dir` is 1 (cw) or -1 (ccw); `frac` in [0,1]. */
  static turnMatrix(face, dir, frac = 1) {
    return axisAngle(FACES[face].axis, -dir * frac * Math.PI / 2);
  }

  turn(face, dir = 1) {
    const m = Cube.turnMatrix(face, dir);
    for (const c of this.layer(face)) {
      c.pos = snap(mulVec(m, c.pos));
      for (const f of c.faces) f.n = snap(mulVec(m, f.n));
    }
  }

  /** Map of world-normal name -> list of sticker names, for testing. */
  facelets(face) {
    const n = FACES[face].axis;
    return this.cubies
      .filter((c) => c.pos[0] * n[0] + c.pos[1] * n[1] + c.pos[2] * n[2] === 1)
      .map((c) => ({ pos: c.pos, name: c.faces.find((f) => f.n[0] === n[0] && f.n[1] === n[1] && f.n[2] === n[2]).name }));
  }

  isSolved() {
    return Object.keys(FACES).every((k) => new Set(this.facelets(k).map((f) => f.name)).size === 1);
  }
}

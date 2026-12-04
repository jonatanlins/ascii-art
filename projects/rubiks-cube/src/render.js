import { dot, mulMat, mulVec, rotX, rotY } from './math.js';

const BLACK = [14, 14, 16];
const STICKER_LIFT = 0.004;
const STICKER_HALF = 0.43;

/**
 * Software rasterizer: perspective projection + z-buffer into a pixel grid
 * that is `cols` wide and `rows*2` tall (one terminal cell = two pixels via ▀).
 */
export class Renderer {
  constructor() { this.resize(80, 24); }

  resize(cols, rows) {
    this.cols = cols; this.rows = rows;
    this.w = cols; this.h = rows * 2;
    this.color = new Array(this.w * this.h).fill(null);
    this.depth = new Float64Array(this.w * this.h);
  }

  clear() { this.color.fill(null); this.depth.fill(0); }

  tri(a, b, c, col) {
    const { w, h } = this;
    const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    const maxX = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
    const maxY = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (area === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area;
        const w1 = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const invZ = w0 * a[2] + w1 * b[2] + w2 * c[2]; // larger = nearer
        const i = y * w + x;
        if (invZ > this.depth[i]) { this.depth[i] = invZ; this.color[i] = col; }
      }
    }
  }

  quad(p, col) {
    this.tri(p[0], p[1], p[2], col);
    this.tri(p[0], p[2], p[3], col);
  }

  /**
   * @param cube   Cube instance
   * @param view   {yaw, pitch}
   * @param anim   null | {face, dir, frac} (frac already eased)
   */
  draw(cube, view, anim) {
    this.clear();
    const R = mulMat(rotX(view.pitch), rotY(view.yaw));
    const dist = 9;
    const f = Math.min(this.w, this.h) * dist / 6.2;
    const cx = this.w / 2, cy = this.h / 2;
    const cam = [0, 0, dist];
    const animSet = anim ? new Set(cube.layer(anim.face)) : null;
    const M = anim ? mulMat(R, mulMatTurn(anim)) : R;

    for (const cubie of cube.cubies) {
      const T = animSet && animSet.has(cubie) ? M : R;
      for (const face of cubie.faces) {
        const n = mulVec(T, face.n);
        const center = mulVec(T, cubie.pos.map((v, i) => v + face.n[i] * 0.5));
        if (dot(n, [cam[0] - center[0], cam[1] - center[1], cam[2] - center[2]]) <= 0) continue;
        const axes = [0, 1, 2].filter((i) => face.n[i] === 0);
        const u = [0, 0, 0], v = [0, 0, 0];
        u[axes[0]] = 1; v[axes[1]] = 1;
        const build = (half, lift) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv]) => {
          const p = cubie.pos.map((c, i) => c + face.n[i] * (0.5 + lift) + u[i] * su * half + v[i] * sv * half);
          const q = mulVec(T, p);
          const d = dist - q[2];
          return [cx + f * q[0] / d, cy - f * q[1] / d, 1 / d];
        });
        this.quad(build(0.5, 0), BLACK);
        if (face.color) this.quad(build(STICKER_HALF * 1.0 / 0.5 * 0.5, STICKER_LIFT), face.color);
      }
    }
  }

  /** Serialize the pixel grid to an ANSI string. */
  toAnsi(truecolor, helpLine) {
    const fg = (c) => truecolor ? `\x1b[38;2;${c[0]};${c[1]};${c[2]}m` : `\x1b[38;5;${to256(c)}m`;
    const bg = (c) => truecolor ? `\x1b[48;2;${c[0]};${c[1]};${c[2]}m` : `\x1b[48;5;${to256(c)}m`;
    let out = '\x1b[H';
    const cubeRows = this.rows - 1;
    for (let r = 0; r < cubeRows; r++) {
      let last = '';
      for (let x = 0; x < this.cols; x++) {
        const top = this.color[(r * 2) * this.w + x];
        const bot = this.color[(r * 2 + 1) * this.w + x];
        let s;
        if (!top && !bot) s = '\x1b[0m ';
        else if (top && bot) s = fg(top) + bg(bot) + '▀';
        else if (top) s = '\x1b[49m' + fg(top) + '▀';
        else s = '\x1b[49m' + fg(bot) + '▄';
        const key = s.slice(0, -1);
        out += key === last ? s.slice(-1) : s;
        last = key;
      }
      out += '\x1b[0m\r\n';
    }
    out += '\x1b[0m\x1b[2K' + helpLine.slice(0, this.cols);
    return out;
  }
}

function mulMatTurn(anim) {
  // Imported lazily-free: build turn matrix without a circular import.
  return anim.matrix;
}

function to256([r, g, b]) {
  const q = (v) => Math.round(v / 255 * 5);
  return 16 + 36 * q(r) + 6 * q(g) + q(b);
}

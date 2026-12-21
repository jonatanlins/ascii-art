import { renderHalfBlockGrid } from '../../../shared/ansi.mjs';

export const MAX_INTENSITY = 36;

export const FIRE_PALETTE = [
  [7, 7, 7],
  [31, 7, 7],
  [47, 15, 7],
  [71, 15, 7],
  [87, 23, 7],
  [103, 31, 7],
  [119, 31, 7],
  [143, 39, 7],
  [159, 47, 7],
  [175, 63, 7],
  [191, 71, 7],
  [199, 71, 7],
  [223, 79, 7],
  [223, 87, 7],
  [223, 87, 7],
  [215, 95, 7],
  [215, 95, 7],
  [215, 103, 15],
  [207, 111, 15],
  [207, 119, 15],
  [207, 127, 15],
  [207, 135, 23],
  [199, 135, 23],
  [199, 143, 23],
  [199, 151, 31],
  [191, 159, 31],
  [191, 159, 31],
  [191, 167, 39],
  [191, 167, 39],
  [191, 175, 47],
  [183, 175, 47],
  [183, 183, 47],
  [183, 183, 55],
  [207, 207, 111],
  [223, 223, 159],
  [239, 239, 199],
  [255, 255, 255],
];

/**
 * Simple Mulberry32 deterministic PRNG for reproducible tests and demo recordings.
 */
export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Classic Doom cellular fire simulation rendered via half-block characters (▀/▄).
 */
export class FireSimulation {
  constructor(cols = 80, rows = 24, { intensity = MAX_INTENSITY, wind = 0, seed = null } = {}) {
    this.intensity = clamp(Math.round(intensity), 0, MAX_INTENSITY);
    this.wind = clamp(Math.round(wind), -2, 2);
    this.rng = seed != null ? createSeededRandom(seed) : Math.random;
    this.cols = 0;
    this.rows = 0;
    this.width = 0;
    this.height = 0;
    this.grid = new Uint8Array(0);
    this.resize(cols, rows);
  }

  resize(cols, rows) {
    const c = Math.max(1, Math.floor(cols));
    const r = Math.max(1, Math.floor(rows));
    this.cols = c;
    this.rows = r;
    this.width = c;
    this.height = r * 2;
    this.grid = new Uint8Array(this.width * this.height);
    this.applySource();
  }

  applySource() {
    const start = (this.height - 1) * this.width;
    this.grid.fill(this.intensity, start, this.grid.length);
  }

  setIntensity(value) {
    this.intensity = clamp(Math.round(value), 0, MAX_INTENSITY);
    this.applySource();
  }

  setWind(value) {
    this.wind = clamp(Math.round(value), -2, 2);
  }

  step() {
    const { width, height, grid, wind, rng } = this;
    for (let y = 0; y < height - 1; y++) {
      const rowOffset = y * width;
      const belowOffset = rowOffset + width;
      for (let x = 0; x < width; x++) {
        const decay = Math.floor(rng() * 3);
        const srcX = clamp(x + decay - wind, 0, width - 1);
        const src = grid[belowOffset + srcX];
        grid[rowOffset + x] = src > decay ? src - decay : 0;
      }
    }
  }

  render({ truecolor = true, syncOutput = true, hudLine = null } = {}) {
    const { cols, rows, width, height, grid } = this;
    const renderRows = hudLine != null ? rows + 1 : rows;
    return renderHalfBlockGrid({
      cols,
      rows: renderRows,
      getPixel: (x, y) => {
        if (y >= height) return null;
        const val = grid[y * width + x];
        return val > 0 ? FIRE_PALETTE[val] : null;
      },
      truecolor,
      syncOutput,
      lineEnding: '\r\n',
      footerLine: hudLine,
    });
  }
}

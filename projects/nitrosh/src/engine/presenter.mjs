/**
 * Differential half-block ANSI presenter for NitroSH.
 * Composites PixelCanvas viewports, crisp text overlays, and multi-row HUD clusters.
 */
import {
  CURSOR_HOME,
  HALF_UPPER,
  RESET,
  SYNC_END,
  SYNC_START,
  bgColor,
  fgColor,
  moveTo,
} from '../../../../shared/ansi.mjs';

function packRgb(rgb) {
  return ((rgb[0] & 0xfc) << 16) | ((rgb[1] & 0xfc) << 8) | (rgb[2] & 0xfc);
}

/**
 * Each overlay entry: { row, col, text, fg: [r,g,b], bg: [r,g,b] | null }
 * Each hudLine: string (may contain plain text or ANSI escapes; raw length padded to cols)
 */
export class NitroPresenter {
  constructor(cols = 80, rows = 24, { truecolor = true } = {}) {
    this.cols = 0;
    this.rows = 0;
    this.truecolor = truecolor;
    this.prevChar = new Uint16Array(0);
    this.prevFg = new Int32Array(0);
    this.prevBg = new Int32Array(0);
    this.forceFullRedraw = true;
    this.resize(cols, rows);
  }

  invalidate() {
    this.forceFullRedraw = true;
  }

  resize(cols, rows) {
    const c = Math.max(1, Math.floor(cols));
    const r = Math.max(1, Math.floor(rows));
    if (c === this.cols && r === this.rows) return;
    this.cols = c;
    this.rows = r;
    const count = c * r;
    this.prevChar = new Uint16Array(count);
    this.prevFg = new Int32Array(count);
    this.prevBg = new Int32Array(count);
    this.invalidate();
  }

  present(canvas, hudLines = [], overlays = [], { syncOutput = true } = {}) {
    const { cols, rows, truecolor, prevChar, prevFg, prevBg } = this;
    const hudCount = Math.min(rows, hudLines.length);
    const viewRows = Math.max(0, rows - hudCount);
    const full = this.forceFullRedraw;
    this.forceFullRedraw = false;

    // Build per-row overlay lookup map for viewport text compositing
    const overlayCells = overlays.length > 0 ? new Map() : null;
    if (overlayCells) {
      for (let i = 0; i < overlays.length; i++) {
        const ov = overlays[i];
        const r = Math.floor(ov.row);
        if (r < 0 || r >= viewRows) continue;
        const text = ov.text || '';
        const fg = ov.fg || [248, 250, 252];
        const bg = ov.bg ?? null;
        for (let k = 0; k < text.length; k++) {
          const c = Math.floor(ov.col) + k;
          if (c < 0 || c >= cols) continue;
          overlayCells.set(r * cols + c, { ch: text[k], fg, bg });
        }
      }
    }

    const parts = [];
    if (syncOutput) parts.push(SYNC_START);
    if (full) parts.push(CURSOR_HOME);

    let curX = full ? 0 : -1;
    let curY = full ? 0 : -1;
    let activeFg = -2;
    let activeBg = -2;

    const data = canvas.data;
    const cw = canvas.width;
    const ch = canvas.height;
    const topRgb = [0, 0, 0];
    const botRgb = [0, 0, 0];

    for (let cy = 0; cy < viewRows; cy++) {
      const yTop = Math.min(ch - 1, cy * 2);
      const yBot = Math.min(ch - 1, cy * 2 + 1);
      const rowBase = cy * cols;
      const topRowOff = yTop * cw * 3;
      const botRowOff = yBot * cw * 3;

      for (let cx = 0; cx < cols; cx++) {
        const idx = rowBase + cx;
        const px = Math.min(cw - 1, cx);
        const ti = topRowOff + px * 3;
        const bi = botRowOff + px * 3;

        topRgb[0] = data[ti];
        topRgb[1] = data[ti + 1];
        topRgb[2] = data[ti + 2];
        botRgb[0] = data[bi];
        botRgb[1] = data[bi + 1];
        botRgb[2] = data[bi + 2];

        let glyph = HALF_UPPER;
        let fg = topRgb;
        let bg = botRgb;

        if (overlayCells) {
          const ov = overlayCells.get(idx);
          if (ov) {
            glyph = ov.ch;
            fg = ov.fg;
            bg = ov.bg || botRgb;
          }
        }

        const cCode = glyph.charCodeAt(0);
        const qFg = packRgb(fg);
        const qBg = packRgb(bg);

        if (!full && prevChar[idx] === cCode && prevFg[idx] === qFg && prevBg[idx] === qBg) {
          continue;
        }

        prevChar[idx] = cCode;
        prevFg[idx] = qFg;
        prevBg[idx] = qBg;

        if (curY !== cy || curX !== cx) {
          parts.push(moveTo(cy + 1, cx + 1));
          curY = cy;
          curX = cx;
        }

        if (activeBg !== qBg) {
          parts.push(bgColor(bg, truecolor));
          activeBg = qBg;
        }
        if (activeFg !== qFg) {
          parts.push(fgColor(fg, truecolor));
          activeFg = qFg;
        }
        parts.push(glyph);
        curX++;
      }
    }

    // Paint HUD rows cleanly at the bottom (resetting style per line so ANSI inside HUD works)
    for (let hIdx = 0; hIdx < hudCount; hIdx++) {
      const row = viewRows + hIdx;
      parts.push(RESET, moveTo(row + 1, 1), hudLines[hIdx]);
      const base = row * cols;
      for (let cx = 0; cx < cols; cx++) {
        prevChar[base + cx] = 0xffff;
        prevFg[base + cx] = -3;
        prevBg[base + cx] = -3;
      }
      curX = -1;
      curY = -1;
      activeFg = -2;
      activeBg = -2;
    }

    parts.push(RESET);
    if (syncOutput) parts.push(SYNC_END);
    return parts.join('');
  }

  /**
   * Plain-text ASCII snapshot (no ANSI escapes) for automated tests & quick visual inspection.
   */
  renderPlainSnapshot(canvas, hudLines = [], overlays = []) {
    const { cols, rows } = this;
    const hudCount = Math.min(rows, hudLines.length);
    const viewRows = Math.max(0, rows - hudCount);
    const ramp = ' .:-=+*#%@';

    const grid = [];
    const data = canvas.data;
    const cw = canvas.width;
    const ch = canvas.height;

    for (let cy = 0; cy < viewRows; cy++) {
      const yTop = Math.min(ch - 1, cy * 2);
      const yBot = Math.min(ch - 1, cy * 2 + 1);
      const chars = [];
      for (let cx = 0; cx < cols; cx++) {
        const px = Math.min(cw - 1, cx);
        const ti = (yTop * cw + px) * 3;
        const bi = (yBot * cw + px) * 3;
        const r = (data[ti] + data[bi]) * 0.5;
        const g = (data[ti + 1] + data[bi + 1]) * 0.5;
        const b = (data[ti + 2] + data[bi + 2]) * 0.5;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const idx = Math.min(ramp.length - 1, Math.floor((lum / 256) * ramp.length));
        chars.push(ramp[idx]);
      }
      grid.push(chars);
    }

    for (let i = 0; i < overlays.length; i++) {
      const ov = overlays[i];
      const r = Math.floor(ov.row);
      if (r < 0 || r >= viewRows) continue;
      const text = ov.text || '';
      for (let k = 0; k < text.length; k++) {
        const c = Math.floor(ov.col) + k;
        if (c >= 0 && c < cols) grid[r][c] = text[k];
      }
    }

    const lines = grid.map((row) => row.join(''));
    for (let hIdx = 0; hIdx < hudCount; hIdx++) {
      const stripped = String(hudLines[hIdx]).replace(/\x1b\[[0-9;]*m/g, '');
      lines.push(stripped.slice(0, cols).padEnd(cols, ' '));
    }
    return lines.join('\n');
  }
}

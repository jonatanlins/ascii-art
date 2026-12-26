/**
 * Compact Uint8Array RGB framebuffer with scanline trapezoid rasterizer and clipping.
 */
export class PixelCanvas {
  constructor(width = 80, height = 40) {
    this.width = 0;
    this.height = 0;
    this.data = new Uint8Array(0);
    this.resize(width, height);
  }

  resize(width, height) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.data = new Uint8Array(w * h * 3);
  }

  clear(r = 0, g = 0, b = 0) {
    const d = this.data;
    const len = d.length;
    for (let i = 0; i < len; i += 3) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
  }

  setPixel(x, y, r, g, b) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    const idx = (iy * this.width + ix) * 3;
    const d = this.data;
    d[idx] = r;
    d[idx + 1] = g;
    d[idx + 2] = b;
  }

  blendPixel(x, y, r, g, b, alpha) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    const a = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;
    const inv = 1 - a;
    const idx = (iy * this.width + ix) * 3;
    const d = this.data;
    d[idx] = Math.round(d[idx] * inv + r * a);
    d[idx + 1] = Math.round(d[idx + 1] * inv + g * a);
    d[idx + 2] = Math.round(d[idx + 2] * inv + b * a);
  }

  fillHLine(x1, x2, y, r, g, b) {
    const iy = Math.floor(y);
    if (iy < 0 || iy >= this.height) return;
    let sx = Math.floor(x1);
    let ex = Math.ceil(x2);
    if (sx > ex) {
      const tmp = sx;
      sx = ex;
      ex = tmp;
    }
    if (sx < 0) sx = 0;
    if (ex > this.width) ex = this.width;
    if (sx >= ex) return;

    const d = this.data;
    let idx = (iy * this.width + sx) * 3;
    for (let x = sx; x < ex; x++) {
      d[idx++] = r;
      d[idx++] = g;
      d[idx++] = b;
    }
  }

  fillRect(x, y, w, h, r, g, b) {
    let sy = Math.floor(y);
    let ey = Math.floor(y + h);
    let sx = Math.floor(x);
    let ex = Math.floor(x + w);
    if (sx < 0) sx = 0;
    if (ex > this.width) ex = this.width;
    if (sy < 0) sy = 0;
    if (ey > this.height) ey = this.height;
    if (sx >= ex || sy >= ey) return;

    const d = this.data;
    const stride = this.width * 3;
    for (let py = sy; py < ey; py++) {
      let idx = py * stride + sx * 3;
      for (let px = sx; px < ex; px++) {
        d[idx++] = r;
        d[idx++] = g;
        d[idx++] = b;
      }
    }
  }

  /**
   * Scanline trapezoid centered at x1 (half-width w1) at y1 and x2 (half-width w2) at y2.
   */
  fillTrapezoid(x1, w1, y1, x2, w2, y2, r, g, b) {
    let topY = y1;
    let botY = y2;
    let tx = x1;
    let tw = w1;
    let bx = x2;
    let bw = w2;

    if (botY < topY) {
      topY = y2;
      botY = y1;
      tx = x2;
      tw = w2;
      bx = x1;
      bw = w1;
    }

    const startY = Math.max(0, Math.floor(topY));
    const endY = Math.min(this.height, Math.ceil(botY));
    if (startY >= endY) return;

    const span = botY - topY;
    const d = this.data;
    const width = this.width;
    const stride = width * 3;

    for (let py = startY; py < endY; py++) {
      const t = span > 0.001 ? (py + 0.5 - topY) / span : 0;
      const cx = tx + (bx - tx) * t;
      const cw = tw + (bw - tw) * t;
      let sx = Math.floor(cx - cw);
      let ex = Math.ceil(cx + cw);
      if (sx < 0) sx = 0;
      if (ex > width) ex = width;
      if (sx >= ex) continue;

      let idx = py * stride + sx * 3;
      for (let px = sx; px < ex; px++) {
        d[idx++] = r;
        d[idx++] = g;
        d[idx++] = b;
      }
    }
  }

  /**
   * Filled horizontal band between two screen-x edges [left1..right1] at y1 and [left2..right2] at y2.
   */
  fillQuadBand(l1, r1, y1, l2, r2, y2, r, g, b) {
    let topY = y1;
    let botY = y2;
    let tl = l1;
    let tr = r1;
    let bl = l2;
    let br = r2;

    if (botY < topY) {
      topY = y2;
      botY = y1;
      tl = l2;
      tr = r2;
      bl = l1;
      br = r1;
    }

    const startY = Math.max(0, Math.floor(topY));
    const endY = Math.min(this.height, Math.ceil(botY));
    if (startY >= endY) return;

    const span = botY - topY;
    const d = this.data;
    const width = this.width;
    const stride = width * 3;

    for (let py = startY; py < endY; py++) {
      const t = span > 0.001 ? (py + 0.5 - topY) / span : 0;
      let sx = Math.floor(tl + (bl - tl) * t);
      let ex = Math.ceil(tr + (br - tr) * t);
      if (sx > ex) {
        const tmp = sx;
        sx = ex;
        ex = tmp;
      }
      if (sx < 0) sx = 0;
      if (ex > width) ex = width;
      if (sx >= ex) continue;

      let idx = py * stride + sx * 3;
      for (let px = sx; px < ex; px++) {
        d[idx++] = r;
        d[idx++] = g;
        d[idx++] = b;
      }
    }
  }

  drawLine(x0, y0, x1, y1, r, g, b) {
    let ix0 = Math.floor(x0);
    let iy0 = Math.floor(y0);
    const ix1 = Math.floor(x1);
    const iy1 = Math.floor(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = -Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;

    for (let steps = 0; steps < this.width + this.height + 16; steps++) {
      this.setPixel(ix0, iy0, r, g, b);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        ix0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }
}

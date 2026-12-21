export const ESC = '\x1b';
export const ALT_SCREEN_ENTER = '\x1b[?1049h';
export const ALT_SCREEN_EXIT = '\x1b[?1049l';
export const CURSOR_HIDE = '\x1b[?25l';
export const CURSOR_SHOW = '\x1b[?25h';
export const CLEAR_SCREEN = '\x1b[2J';
export const CLEAR_LINE = '\x1b[2K';
export const CURSOR_HOME = '\x1b[H';
export const RESET = '\x1b[0m';
export const BG_DEFAULT = '\x1b[49m';
export const SYNC_START = '\x1b[?2026h';
export const SYNC_END = '\x1b[?2026l';
export const HALF_UPPER = '▀';
export const HALF_LOWER = '▄';

export function moveTo(row, col) {
  return `\x1b[${row};${col}H`;
}

export function supportsTruecolor(env = process.env) {
  return /truecolor|24bit/i.test(env.COLORTERM || '');
}

export function rgbTo256(r, g, b) {
  const q = (v) => Math.round((v / 255) * 5);
  return 16 + 36 * q(r) + 6 * q(g) + q(b);
}

export function fgRgb(r, g, b) {
  return `\x1b[38;2;${r};${g};${b}m`;
}

export function bgRgb(r, g, b) {
  return `\x1b[48;2;${r};${g};${b}m`;
}

export function fgColor(rgb, truecolor = true) {
  return truecolor
    ? fgRgb(rgb[0], rgb[1], rgb[2])
    : `\x1b[38;5;${rgbTo256(rgb[0], rgb[1], rgb[2])}m`;
}

export function bgColor(rgb, truecolor = true) {
  return truecolor
    ? bgRgb(rgb[0], rgb[1], rgb[2])
    : `\x1b[48;5;${rgbTo256(rgb[0], rgb[1], rgb[2])}m`;
}

export function stripSyncOutput(str) {
  return str.replaceAll(SYNC_START, '').replaceAll(SYNC_END, '');
}

/**
 * Serializes a cols x (rows * 2) pixel grid into ANSI output using half-block
 * characters (▀ / ▄) with run-length SGR deduplication.
 *
 * `getPixel(x, y)` must return `[r, g, b]` or `null` (transparent / terminal bg).
 */
export function renderHalfBlockGrid({
  cols,
  rows,
  getPixel,
  truecolor = true,
  syncOutput = true,
  lineEnding = '\r\n',
  footerLine = null,
}) {
  const pixelRows = footerLine != null ? Math.max(0, rows - 1) : rows;
  const parts = [];
  if (syncOutput) parts.push(SYNC_START);
  parts.push(CURSOR_HOME);

  for (let r = 0; r < pixelRows; r++) {
    let lastStyle = '';
    const yTop = r * 2;
    const yBot = yTop + 1;

    for (let x = 0; x < cols; x++) {
      const top = getPixel(x, yTop);
      const bot = getPixel(x, yBot);
      let style;
      let ch;

      if (!top && !bot) {
        style = RESET;
        ch = ' ';
      } else if (top && bot) {
        style = fgColor(top, truecolor) + bgColor(bot, truecolor);
        ch = HALF_UPPER;
      } else if (top) {
        style = BG_DEFAULT + fgColor(top, truecolor);
        ch = HALF_UPPER;
      } else {
        style = BG_DEFAULT + fgColor(bot, truecolor);
        ch = HALF_LOWER;
      }

      if (style === lastStyle) {
        parts.push(ch);
      } else {
        parts.push(style, ch);
        lastStyle = style;
      }
    }

    parts.push(RESET);
    if (footerLine != null || r < pixelRows - 1) {
      parts.push(lineEnding);
    }
  }

  if (footerLine != null) {
    parts.push(RESET, CLEAR_LINE, footerLine.slice(0, cols));
  }

  parts.push(RESET);
  if (syncOutput) parts.push(SYNC_END);
  return parts.join('');
}

/**
 * Viewport text overlays for Title/Garage menu, Countdown lights, Pause dialog,
 * Podium / Grand Prix Results, and small-terminal guard.
 */
import { DIFFICULTIES, PLAYER_CARS } from '../data/cars.mjs';
import { TRACKS } from '../data/tracks.mjs';
import { formatOrdinal, formatTime } from './hud.mjs';

const LOGO_LINES = [
  '█▄ █ █ ▀█▀ █▀█ █▀█ █▀▀ █ █',
  '█ ▀█ █  █  █▀▄ █▄█ ▄▄█ █▀█',
];

function boxLines(row, col, width, lines, fg = [244, 246, 252], bg = [10, 14, 26], borderFg = [72, 212, 255]) {
  const overlays = [];
  const innerW = Math.max(4, width - 2);
  overlays.push({ row, col, text: `╔${'═'.repeat(innerW)}╗`, fg: borderFg, bg });

  for (let i = 0; i < lines.length; i++) {
    const item = lines[i];
    const text = typeof item === 'string' ? item : item.text;
    const itemFg = typeof item === 'string' ? fg : item.fg || fg;
    const itemBg = typeof item === 'string' ? bg : item.bg || bg;
    const clipped = text.slice(0, innerW).padEnd(innerW, ' ');
    overlays.push({ row: row + 1 + i, col, text: '║', fg: borderFg, bg });
    overlays.push({ row: row + 1 + i, col: col + 1, text: clipped, fg: itemFg, bg: itemBg });
    overlays.push({ row: row + 1 + i, col: col + 1 + innerW, text: '║', fg: borderFg, bg });
  }

  overlays.push({ row: row + 1 + lines.length, col, text: `╚${'═'.repeat(innerW)}╝`, fg: borderFg, bg });
  return overlays;
}

function statBar(val, max = 10) {
  const clamped = Math.max(0, Math.min(max, val));
  return '█'.repeat(clamped) + '░'.repeat(max - clamped);
}

export function buildCountdownOverlays(race, cols, viewRows) {
  if (race.state !== 'countdown') return [];
  const t = race.countdownTimer;
  const beat = t > 2.2 ? 3 : t > 1.2 ? 2 : t > 0.2 ? 1 : 0;
  const lightColor = beat === 3 ? [255, 62, 62] : beat === 2 ? [255, 168, 42] : beat === 1 ? [255, 224, 52] : [76, 255, 128];
  const label = beat > 0 ? `  [ ● ]  ${beat}  [ ● ]  ` : '  [ ● ]  GO!  [ ● ]  ';
  const r = Math.max(1, Math.floor(viewRows * 0.28));
  const c = Math.max(0, Math.floor((cols - label.length) * 0.5));
  return [
    {
      row: r,
      col: c,
      text: label,
      fg: lightColor,
      bg: [12, 16, 28],
    },
  ];
}

export function buildMenuOverlays(menu, cols, viewRows) {
  const w = Math.min(cols - 4, 62);
  const car = PLAYER_CARS[menu.carIndex];
  const track = TRACKS[menu.trackIndex];
  const diff = DIFFICULTIES[menu.diffIndex];
  const modeLabel = menu.gpMode ? 'GRAND PRIX (4 RACES)' : 'SINGLE RACE';
  const gearLabel = menu.manualGearbox ? 'MANUAL (X/Z)' : 'AUTOMATIC';
  const gasLabel = menu.autoGas ? 'AUTO THROTTLE' : 'MANUAL (↑/W)';

  const items = [
    { label: 'MODE', value: `< ${modeLabel} >` },
    { label: 'TRACK', value: `< ${track.name} (${track.country}) >` },
    { label: 'CAR', value: `< ${car.name} — ${car.displayTopKmh} KM/H >` },
    { label: 'CLASS', value: `< ${diff.name} >` },
    { label: 'SHIFT', value: `< ${gearLabel} >` },
    { label: 'THROTTLE', value: `< ${gasLabel} >` },
    { label: 'START', value: '>>> PRESS ENTER TO RACE <<<' },
  ];

  const white = [244, 246, 252];
  const cyan = [76, 234, 255];
  const gold = [255, 218, 68];
  const dim = [148, 160, 186];
  const selBg = [28, 42, 72];
  const baseBg = [10, 14, 26];

  const lines = [];
  for (const logo of LOGO_LINES) {
    const pad = Math.max(0, Math.floor((w - 2 - logo.length) / 2));
    lines.push({ text: ' '.repeat(pad) + logo, fg: gold, bg: baseBg });
  }
  const sub = 'ZERO-DEPENDENCY TERMINAL ARCADE RACER';
  lines.push({
    text: ' '.repeat(Math.max(0, Math.floor((w - 2 - sub.length) / 2))) + sub,
    fg: cyan,
    bg: baseBg,
  });
  lines.push({ text: '', fg: dim, bg: baseBg });

  for (let i = 0; i < items.length; i++) {
    const isSel = i === menu.cursor;
    const prefix = isSel ? ' ❯ ' : '   ';
    const content =
      items[i].label === 'START'
        ? `${prefix}${items[i].value}`
        : `${prefix}${items[i].label.padEnd(9)}${items[i].value}`;
    lines.push({
      text: content,
      fg: items[i].label === 'START' ? (isSel ? [92, 255, 142] : gold) : isSel ? white : dim,
      bg: isSel ? selBg : baseBg,
    });
  }

  // Car stats strip when viewport is tall enough
  if (viewRows >= 18) {
    lines.push({ text: '', fg: dim, bg: baseBg });
    lines.push({
      text: `   SPD ${statBar(car.stats.speed, 10)}  ACC ${statBar(car.stats.accel, 10)}`,
      fg: car.palette.highlight,
      bg: baseBg,
    });
    lines.push({
      text: `   HDL ${statBar(car.stats.handling, 10)}  FUL ${statBar(car.stats.fuel, 10)}`,
      fg: car.palette.highlight,
      bg: baseBg,
    });
  }

  if (viewRows >= 20) {
    lines.push({ text: '   [↑↓]Move  [←→]Change  [Enter]Race  [Q]Quit', fg: dim, bg: baseBg });
  }

  const boxH = lines.length + 2;
  const startRow = Math.max(0, Math.floor((viewRows - boxH) * 0.45));
  const startCol = Math.max(0, Math.floor((cols - w) * 0.5));
  return boxLines(startRow, startCol, w, lines, white, baseBg, cyan);
}

export function buildPauseOverlays(cols, viewRows) {
  const w = Math.min(cols - 4, 42);
  const lines = [
    { text: '            PAUSED', fg: [255, 222, 72] },
    { text: '' },
    { text: '  [P / Space]  Resume Race', fg: [244, 246, 252] },
    { text: '  [R]          Restart Track', fg: [244, 246, 252] },
    { text: '  [M]          Return to Menu', fg: [244, 246, 252] },
    { text: '  [Q / Esc]    Quit NitroSH', fg: [188, 198, 218] },
  ];
  const r = Math.max(1, Math.floor((viewRows - (lines.length + 2)) * 0.42));
  const c = Math.max(0, Math.floor((cols - w) * 0.5));
  return boxLines(r, c, w, lines, [244, 246, 252], [10, 14, 26], [255, 216, 68]);
}

export function buildFinishOverlays(race, cols, viewRows, gpState = null) {
  const w = Math.min(cols - 4, 52);
  const rank = race.finalPosition;
  const titleColor = rank === 1 ? [255, 224, 68] : rank <= 3 ? [118, 242, 168] : [255, 168, 92];
  const lines = [
    { text: `   FINISHED ${formatOrdinal(rank)} OF ${race.rivals.length + 1} — ${race.track.name.toUpperCase()}`, fg: titleColor },
    { text: '' },
    { text: `   TOTAL TIME : ${formatTime(race.totalTime)}`, fg: [244, 246, 252] },
    { text: `   BEST LAP   : ${formatTime(race.bestLap)}`, fg: [244, 246, 252] },
    { text: `   TOP SPEED  : ${race.peakKmh} KM/H`, fg: [76, 232, 255] },
  ];

  if (gpState) {
    lines.push({ text: '' });
    lines.push({ text: `   GRAND PRIX POINTS (${gpState.raceIndex + 1}/${TRACKS.length}): ${gpState.playerPoints} PTS`, fg: [255, 218, 68] });
    const nextHint = gpState.hasNext
      ? '   [Enter] Next Race   [M] Menu   [Q] Quit'
      : '   [Enter] New Cup     [M] Menu   [Q] Quit';
    lines.push({ text: nextHint, fg: [148, 248, 172] });
  } else {
    lines.push({ text: '' });
    lines.push({ text: '   [Enter] Race Again   [M] Menu   [Q] Quit', fg: [148, 248, 172] });
  }

  const r = Math.max(1, Math.floor((viewRows - (lines.length + 2)) * 0.4));
  const c = Math.max(0, Math.floor((cols - w) * 0.5));
  return boxLines(r, c, w, lines, [244, 246, 252], [10, 14, 26], titleColor);
}

export function buildTooSmallOverlay(cols, rows) {
  const msg = `Terminal too small (${cols}x${rows}). Need >= 60x18.`;
  return [
    {
      row: Math.max(0, Math.floor(rows / 2)),
      col: Math.max(0, Math.floor((cols - msg.length) / 2)),
      text: msg,
      fg: [255, 218, 68],
      bg: [12, 14, 22],
    },
  ];
}

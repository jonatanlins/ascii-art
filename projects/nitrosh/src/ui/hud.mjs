/**
 * Retro Top Gear bottom instrument cluster HUD (3-4 rows).
 * Cleanly fits 80x24 terminals and expands on wider screens.
 */
import { RESET, bgColor, fgColor } from '../../../../shared/ansi.mjs';
import { clamp } from '../core/color.mjs';

export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '--:--.-';
  const mins = Math.floor(sec / 60);
  const s = sec % 60;
  const whole = Math.floor(s);
  const tenths = Math.floor((s - whole) * 10);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenths}`;
}

export function formatOrdinal(rank) {
  if (rank === 1) return '1ST';
  if (rank === 2) return '2ND';
  if (rank === 3) return '3RD';
  return `${rank}TH`;
}

function visibleLen(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '').length;
}

function padAnsiLine(str, cols, bgSeq) {
  const vLen = visibleLen(str);
  const pad = vLen < cols ? ' '.repeat(cols - vLen) : '';
  return `${bgSeq}${str}${pad}${RESET}`;
}

function buildProgressBar(race, width) {
  const barW = clamp(width, 10, 26);
  const chars = new Array(barW).fill('─');
  const trackLen = race.track.trackLength;
  const pitIdx = clamp(Math.floor((race.track.pitStart / race.track.segments.length) * (barW - 1)), 0, barW - 1);
  chars[pitIdx] = 'P';

  for (let i = 0; i < race.rivals.length; i++) {
    const rv = race.rivals[i];
    const rIdx = clamp(Math.floor((rv.z / trackLen) * (barW - 1)), 0, barW - 1);
    chars[rIdx] = '·';
  }
  const pIdx = clamp(Math.floor((race.position / trackLen) * (barW - 1)), 0, barW - 1);
  chars[pIdx] = '●';
  return `[${chars.join('')}]`;
}

function buildRpmBar(rpm, width, tc) {
  const filled = Math.round(clamp(rpm, 0, 1) * width);
  let out = '';
  for (let i = 0; i < width; i++) {
    const ratio = i / Math.max(1, width - 1);
    const col = ratio < 0.55 ? [72, 232, 112] : ratio < 0.8 ? [255, 214, 48] : [255, 62, 62];
    if (i < filled) {
      out += `${fgColor(col, tc)}█`;
    } else {
      out += `${fgColor([46, 52, 68], tc)}░`;
    }
  }
  return out;
}

function buildFuelBar(fuel, width, tc, blinkOn) {
  const filled = Math.round(clamp(fuel / 100, 0, 1) * width);
  const low = fuel <= 25;
  const col = low ? (blinkOn ? [255, 62, 62] : [255, 168, 52]) : fuel <= 50 ? [255, 208, 56] : [76, 232, 132];
  return `${fgColor(col, tc)}${'█'.repeat(filled)}${fgColor([46, 52, 68], tc)}${'░'.repeat(width - filled)}`;
}

export function getHudRowCount(rows) {
  return rows >= 22 ? 4 : 3;
}

export function buildHudLines(race, cols, rows, { truecolor = true, autoGas = true, timeSec = 0 } = {}) {
  const bg = bgColor([12, 15, 24], truecolor);
  const dim = fgColor([128, 140, 164], truecolor);
  const white = fgColor([244, 246, 252], truecolor);
  const cyan = fgColor([72, 232, 255], truecolor);
  const gold = fgColor([255, 216, 68], truecolor);
  const red = fgColor([255, 76, 76], truecolor);
  const green = fgColor([82, 240, 136], truecolor);

  const kmh = race.getDisplayKmh();
  const pos = race.state === 'finished' ? race.finalPosition : race.getPosition();
  const totalCars = race.rivals.length + 1;
  const gearMode = race.manualGearbox ? 'MAN' : 'AUTO';
  const blinkOn = Math.floor(timeSec * 6) % 2 === 0;

  // Row 1: Track badge, active alert / curve pill, and compact mini-map progress bar
  const trackLabel = ` ${gold}${race.track.name.toUpperCase()}${dim} (${race.track.country})`;
  const activeBanner = race.alertText
    ? `${fgColor(race.alertColor, truecolor)} ${race.alertText} `
    : race.curveWarning
      ? `${gold} ${race.curveWarning} `
      : race.inPitLane
        ? `${green} PIT LANE `
        : '';
  const mapW = cols >= 100 ? 22 : 14;
  const mapStr = `${dim}${buildProgressBar(race, mapW)} `;
  const r1Left = `${trackLabel}  ${activeBanner}`;
  const r1Gap = Math.max(1, cols - visibleLen(r1Left) - visibleLen(mapStr));
  const row1 = padAnsiLine(`${r1Left}${' '.repeat(r1Gap)}${mapStr}`, cols, bg);

  // Row 2: Telemetry strip (Speed, Gear, Pos, Lap, Time, Nitro)
  const spdCol = race.nitroTimer > 0 ? cyan : kmh >= race.car.displayTopKmh * 0.92 ? gold : white;
  const nitroBlocks = [0, 1, 2]
    .map((i) => (i < race.nitroCharges ? `${cyan}[N]` : `${dim}[ ]`))
    .join('');

  const r2Compact = cols < 92;
  const row2Core = r2Compact
    ? ` ${spdCol}${String(kmh).padStart(3)} ${dim}KM/H  ${white}G${race.gear}${dim}:${gearMode}  ${gold}${formatOrdinal(pos)}${dim}/${totalCars}  ${white}L${race.lap}/${race.track.laps}  ${white}${formatTime(race.totalTime)}  ${dim}NITRO ${nitroBlocks}`
    : ` ${dim}SPD ${spdCol}${String(kmh).padStart(3)} KM/H   ${dim}GEAR ${white}G${race.gear} ${dim}(${gearMode})   ${dim}POS ${gold}${formatOrdinal(pos)}${dim}/${totalCars}   ${dim}LAP ${white}${race.lap}/${race.track.laps}   ${dim}TIME ${white}${formatTime(race.totalTime)}   ${dim}NITRO ${nitroBlocks}`;
  const row2 = padAnsiLine(row2Core, cols, bg);

  // Row 3: RPM Tachometer + Fuel Gauge
  const rpmW = cols >= 110 ? 28 : cols >= 92 ? 22 : 16;
  const fuelW = cols >= 110 ? 20 : cols >= 92 ? 16 : 12;
  const fuelPct = Math.round(race.fuel);
  const fuelCol = fuelPct <= 25 ? (blinkOn ? red : gold) : white;
  const row3Core = ` ${dim}RPM ${buildRpmBar(race.rpm, rpmW, truecolor)}   ${dim}FUEL ${buildFuelBar(race.fuel, fuelW, truecolor, blinkOn)} ${fuelCol}${String(fuelPct).padStart(3)}%`;
  const row3 = padAnsiLine(row3Core, cols, bg);

  if (getHudRowCount(rows) === 3) {
    return [row1, row2, row3];
  }

  // Row 4: Compact keybind bar
  const gasLabel = autoGas ? 'AUTO' : 'MAN';
  const shiftLabel = race.manualGearbox ? 'MAN' : 'AUTO';
  const hint = cols >= 104
    ? ` [←→/AD]Steer  [↓/S]Brake  [Space/N]Nitro  [T]Gas:${gasLabel}  [G]Shift:${shiftLabel}  [X/Z]Gear  [P]Pause  [R]Restart  [Q]Quit`
    : ` [←→]Steer [↓]Brake [Space]Nitro [T]Gas:${gasLabel} [G]Shift:${shiftLabel} [P]Pause [Q]Quit`;
  const row4 = padAnsiLine(`${dim}${hint}`, cols, bgColor([8, 10, 18], truecolor));

  return [row1, row2, row3, row4];
}

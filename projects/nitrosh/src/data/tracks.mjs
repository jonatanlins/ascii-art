/**
 * Handcrafted Top Gear-inspired tracks with hills, curves, props, chevrons,
 * and a right-side Pit Lane near the end of each lap.
 */
import { createRng } from '../core/prng.mjs';

export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const ROAD_WIDTH = 2000;

export const TRACKS = [
  { id: 'coast', name: 'Sunset Coast', country: 'USA', laps: 3, desc: 'Golden palms & coastal sweepers' },
  { id: 'tokyo', name: 'Neon Tokyo', country: 'JPN', laps: 3, desc: 'Midnight skyline & fast chicanes' },
  { id: 'alpine', name: 'Alpine Pass', country: 'DEU', laps: 3, desc: 'Snowy crests & blind hills' },
  { id: 'sahara', name: 'Sahara Sunrise', country: 'EGY', laps: 3, desc: 'Blistering straights & hairpins' },
];

export function getTrackMeta(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}

const THEMES = {
  coast: {
    horizonType: 'coast',
    skyTop: [24, 20, 74],
    skyMid: [158, 56, 98],
    skyBottom: [252, 152, 68],
    sunColor: [255, 224, 108],
    sunGlow: [255, 132, 64],
    sunHeight: 0.72,
    sunX: 0.68,
    stars: false,
    mountainFar: [74, 36, 86],
    mountainNear: [44, 26, 62],
    fog: [214, 118, 92],
    fogDensity: 0.0042,
    roadLight: [88, 90, 102],
    roadDark: [74, 76, 88],
    grassLight: [32, 124, 62],
    grassDark: [22, 98, 48],
    rumbleLight: [245, 240, 232],
    rumbleDark: [222, 46, 46],
    lane: [246, 224, 148],
    pitAsphalt: [60, 64, 78],
    pitLine: [255, 208, 48],
    ambientWater: [22, 74, 126],
  },
  tokyo: {
    horizonType: 'city',
    skyTop: [8, 10, 28],
    skyMid: [18, 24, 64],
    skyBottom: [58, 26, 92],
    sunColor: [232, 240, 255],
    sunGlow: [110, 146, 255],
    sunHeight: 0.34,
    sunX: 0.24,
    stars: true,
    mountainFar: [20, 18, 46],
    mountainNear: [14, 16, 36],
    fog: [36, 22, 66],
    fogDensity: 0.0052,
    roadLight: [48, 50, 66],
    roadDark: [36, 38, 52],
    grassLight: [26, 24, 48],
    grassDark: [18, 16, 36],
    rumbleLight: [24, 232, 224],
    rumbleDark: [238, 42, 162],
    lane: [110, 232, 255],
    pitAsphalt: [38, 44, 68],
    pitLine: [255, 214, 64],
    ambientWater: null,
  },
  alpine: {
    horizonType: 'peaks',
    skyTop: [34, 88, 168],
    skyMid: [86, 152, 218],
    skyBottom: [198, 226, 248],
    sunColor: [255, 252, 228],
    sunGlow: [212, 236, 255],
    sunHeight: 0.28,
    sunX: 0.76,
    stars: false,
    mountainFar: [112, 134, 168],
    mountainNear: [52, 74, 98],
    snowCap: [238, 244, 252],
    fog: [168, 204, 232],
    fogDensity: 0.0046,
    roadLight: [92, 96, 108],
    roadDark: [76, 80, 92],
    grassLight: [56, 136, 68],
    grassDark: [40, 110, 52],
    rumbleLight: [244, 246, 250],
    rumbleDark: [208, 44, 44],
    lane: [242, 244, 248],
    pitAsphalt: [68, 72, 84],
    pitLine: [255, 204, 44],
    ambientWater: null,
  },
  sahara: {
    horizonType: 'pyramids',
    skyTop: [82, 46, 98],
    skyMid: [214, 108, 52],
    skyBottom: [252, 204, 108],
    sunColor: [255, 246, 184],
    sunGlow: [255, 178, 78],
    sunHeight: 0.56,
    sunX: 0.42,
    stars: false,
    mountainFar: [168, 96, 48],
    mountainNear: [128, 68, 32],
    fog: [228, 158, 92],
    fogDensity: 0.004,
    roadLight: [104, 88, 78],
    roadDark: [88, 74, 66],
    grassLight: [212, 156, 78],
    grassDark: [186, 132, 62],
    rumbleLight: [252, 238, 208],
    rumbleDark: [198, 62, 34],
    lane: [255, 232, 168],
    pitAsphalt: [74, 66, 62],
    pitLine: [255, 212, 48],
    ambientWater: null,
  },
};

function easeIn(a, b, percent) {
  return a + (b - a) * Math.pow(percent, 2);
}

function easeInOut(a, b, percent) {
  return a + (b - a) * (-Math.cos(percent * Math.PI) / 2 + 0.5);
}

function createBuilder(theme) {
  const segments = [];

  const lastY = () => (segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y);

  function addSegment(curve, y) {
    const n = segments.length;
    const isAlt = Math.floor(n / RUMBLE_LENGTH) % 2 === 0;
    segments.push({
      index: n,
      p1: {
        world: { x: 0, y: lastY(), z: n * SEGMENT_LENGTH },
        camera: { x: 0, y: 0, z: 0 },
        screen: { x: 0, y: 0, w: 0, scale: 0 },
      },
      p2: {
        world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH },
        camera: { x: 0, y: 0, z: 0 },
        screen: { x: 0, y: 0, w: 0, scale: 0 },
      },
      curve,
      sprites: [],
      cars: [],
      pitLane: false,
      clip: 0,
      color: {
        road: isAlt ? theme.roadLight : theme.roadDark,
        grass: isAlt ? theme.grassLight : theme.grassDark,
        rumble: isAlt ? theme.rumbleLight : theme.rumbleDark,
        lane: isAlt ? theme.lane : null,
      },
    });
  }

  function addRoad(enter, hold, leave, curve = 0, y = 0) {
    const startY = lastY();
    const endY = startY + Math.round(y) * SEGMENT_LENGTH;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) {
      addSegment(easeIn(0, curve, n / Math.max(1, enter)), easeInOut(startY, endY, n / Math.max(1, total)));
    }
    for (let n = 0; n < hold; n++) {
      addSegment(curve, easeInOut(startY, endY, (enter + n) / Math.max(1, total)));
    }
    for (let n = 0; n < leave; n++) {
      addSegment(
        easeInOut(curve, 0, n / Math.max(1, leave)),
        easeInOut(startY, endY, (enter + hold + n) / Math.max(1, total)),
      );
    }
  }

  const addStraight = (num = 50) => addRoad(num / 2, num / 2, num / 2, 0, 0);
  const addCurve = (num = 50, curve = 2, height = 0) => addRoad(num / 3, num, num / 3, curve, height);
  const addHill = (num = 40, height = 30) => addRoad(num / 2, num / 2, num / 2, 0, height);

  const addSCurves = (scale = 1) => {
    addRoad(22, 34, 22, -2.6 * scale, 10);
    addRoad(22, 34, 22, 3.6 * scale, -14);
    addRoad(22, 30, 22, -3.2 * scale, 6);
  };

  const addLowRollingHills = (num = 25, height = 22) => {
    addRoad(num, num, num, 0, height / 2);
    addRoad(num, num, num, 0, -height);
    addRoad(num, num, num, 0, height);
    addRoad(num, num, num, 0, -height / 2);
  };

  const addDownhillToEnd = (num = 100) => {
    addRoad(num / 3, num / 3, num / 3, 0, -lastY() / SEGMENT_LENGTH);
  };

  return {
    segments,
    lastY,
    addSegment,
    addRoad,
    addStraight,
    addCurve,
    addHill,
    addSCurves,
    addLowRollingHills,
    addDownhillToEnd,
  };
}

function addSprite(segments, idx, type, offset, solid = false) {
  if (idx < 0 || idx >= segments.length) return;
  segments[idx].sprites.push({ type, offset, solid });
}

function populateTrackDecor(trackId, segments, pitStart, pitEnd, rng) {
  const n = segments.length;

  // Start / finish gantry
  addSprite(segments, 1, 'START_ARCH', 0, false);

  // Curve warning chevrons on the outside of sharp curves
  for (let i = 6; i < n - 6; i++) {
    const seg = segments[i];
    if (i >= pitStart - 4 && i <= pitEnd + 4) continue;
    if (Math.abs(seg.curve) >= 3.2 && i % 6 === 0) {
      if (seg.curve > 0) {
        addSprite(segments, i, 'CHEVRON_LEFT', -1.28, false);
      } else {
        addSprite(segments, i, 'CHEVRON_RIGHT', 1.28, false);
      }
    }
  }

  // Pit lane markings & signs on the right shoulder
  for (let i = pitStart; i <= pitEnd; i++) {
    segments[i].pitLane = true;
    if (i === pitStart || i === pitStart + 8 || i === Math.floor((pitStart + pitEnd) / 2)) {
      addSprite(segments, i, 'PIT_SIGN', 1.95, false);
    }
  }
  addSprite(segments, Math.max(4, pitStart - 16), 'PIT_SIGN', 1.48, false);

  // Track-specific ambient roadside scenery
  for (let i = 10; i < n - 10; i++) {
    const inPitZone = i >= pitStart - 6 && i <= pitEnd + 6;

    if (trackId === 'coast') {
      if (i % 7 === 0) {
        addSprite(segments, i, 'PALM', -1.55 - rng.range(0, 1.4), true);
        if (!inPitZone) {
          addSprite(segments, i, 'PALM', 1.65 + rng.range(0, 1.6), true);
        }
      }
      if (i % 48 === 0 && !inPitZone) {
        const side = i % 96 === 0 ? -1.85 : 1.85;
        addSprite(segments, i, rng.next() > 0.5 ? 'BILLBOARD_NITRO' : 'BILLBOARD_TURBO', side, false);
      }
    } else if (trackId === 'tokyo') {
      if (i % 6 === 0) {
        addSprite(segments, i, 'NEON_LAMP', -1.32, false);
        if (!inPitZone) {
          addSprite(segments, i, 'NEON_LAMP', 1.32, false);
        }
      }
      if (i % 13 === 0) {
        addSprite(segments, i, 'BUILDING', -2.35 - rng.range(0, 1.5), false);
        if (!inPitZone) {
          addSprite(segments, i, 'BUILDING', 2.45 + rng.range(0, 1.5), false);
        }
      }
      if (i % 56 === 0 && !inPitZone) {
        addSprite(segments, i, 'BILLBOARD_NITRO', i % 112 === 0 ? -1.9 : 1.9, false);
      }
    } else if (trackId === 'alpine') {
      if (i % 5 === 0) {
        addSprite(segments, i, 'PINE', -1.48 - rng.range(0, 1.7), true);
        if (!inPitZone) {
          addSprite(segments, i, 'PINE', 1.58 + rng.range(0, 1.7), true);
        }
      }
      if (i % 19 === 0 && !inPitZone) {
        addSprite(segments, i, 'ROCK', rng.next() > 0.5 ? -2.1 : 2.1, true);
      }
      if (i % 60 === 0 && !inPitZone) {
        addSprite(segments, i, 'BILLBOARD_TURBO', -1.95, false);
      }
    } else {
      // Sahara
      if (i % 9 === 0) {
        addSprite(segments, i, rng.next() > 0.35 ? 'CACTUS' : 'ROCK', -1.6 - rng.range(0, 1.8), true);
        if (!inPitZone) {
          addSprite(segments, i, rng.next() > 0.35 ? 'CACTUS' : 'ROCK', 1.7 + rng.range(0, 1.8), true);
        }
      }
      if (i % 52 === 0 && !inPitZone) {
        addSprite(segments, i, i % 104 === 0 ? 'BILLBOARD_NITRO' : 'BILLBOARD_TURBO', 1.9, false);
      }
    }
  }
}

export function buildTrack(trackId = 'coast', seed = 42) {
  const meta = getTrackMeta(trackId);
  const theme = THEMES[meta.id] || THEMES.coast;
  const rng = createRng(`${meta.id}:${seed}`);
  const b = createBuilder(theme);

  if (meta.id === 'coast') {
    b.addStraight(48);
    b.addCurve(52, 2.2, 16);
    b.addLowRollingHills(24, 18);
    b.addCurve(48, -3.4, -12);
    b.addStraight(36);
    b.addSCurves(1.0);
    b.addHill(36, 36);
    b.addCurve(46, 3.8, -16);
    b.addStraight(38);
    b.addCurve(44, -2.6, 12);
    b.addHill(32, -20);
    b.addCurve(50, 4.2, 0);
    b.addStraight(46);
    b.addDownhillToEnd(76);
  } else if (meta.id === 'tokyo') {
    b.addStraight(44);
    b.addCurve(40, -3.8, 12);
    b.addCurve(38, 4.4, -10);
    b.addStraight(32);
    b.addSCurves(1.25);
    b.addHill(30, 30);
    b.addCurve(42, -4.6, -18);
    b.addStraight(40);
    b.addCurve(36, 3.6, 16);
    b.addCurve(36, -3.6, 0);
    b.addStraight(38);
    b.addSCurves(1.1);
    b.addCurve(44, 4.8, -14);
    b.addStraight(42);
    b.addDownhillToEnd(72);
  } else if (meta.id === 'alpine') {
    b.addStraight(40);
    b.addHill(38, 46);
    b.addCurve(44, 3.6, 22);
    b.addHill(34, -44);
    b.addCurve(48, -4.5, 18);
    b.addLowRollingHills(22, 34);
    b.addCurve(42, 4.2, -32);
    b.addStraight(30);
    b.addSCurves(1.2);
    b.addHill(40, 52);
    b.addCurve(46, -4.0, -28);
    b.addHill(32, 24);
    b.addStraight(36);
    b.addDownhillToEnd(80);
  } else {
    // Sahara Sunrise: blistering straights & tight hairpins
    b.addStraight(64);
    b.addCurve(46, 5.2, 8);
    b.addStraight(58);
    b.addHill(34, 28);
    b.addCurve(48, -5.0, -24);
    b.addStraight(52);
    b.addLowRollingHills(24, 20);
    b.addCurve(42, 4.6, 12);
    b.addSCurves(1.05);
    b.addStraight(60);
    b.addCurve(44, -4.8, -10);
    b.addStraight(48);
    b.addDownhillToEnd(78);
  }

  // Guarantee exact loop closure on final segment y === 0
  const lastIdx = b.segments.length - 1;
  if (lastIdx >= 0) {
    const residual = b.segments[lastIdx].p2.world.y;
    if (Math.abs(residual) > 1e-6) {
      const fixSpan = Math.min(20, b.segments.length);
      for (let i = 0; i < fixSpan; i++) {
        const seg = b.segments[b.segments.length - fixSpan + i];
        const t0 = i / fixSpan;
        const t1 = (i + 1) / fixSpan;
        seg.p1.world.y -= residual * easeInOut(0, 1, t0);
        seg.p2.world.y -= residual * easeInOut(0, 1, t1);
      }
      b.segments[lastIdx].p2.world.y = 0;
    }
  }

  const n = b.segments.length;
  const pitStart = Math.max(20, n - 92);
  const pitEnd = Math.max(pitStart + 30, n - 22);

  populateTrackDecor(meta.id, b.segments, pitStart, pitEnd, rng);

  return {
    id: meta.id,
    name: meta.name,
    country: meta.country,
    laps: meta.laps,
    theme,
    segments: b.segments,
    trackLength: n * SEGMENT_LENGTH,
    pitStart,
    pitEnd,
  };
}

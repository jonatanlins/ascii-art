/**
 * Classic Top Gear pseudo-3D road projection renderer.
 * Draws sky gradient, sun/stars, parallax horizon silhouettes, perspective road
 * segments with pit lane & rumble strips, hill-clipped props/rivals, player car,
 * nitro flames, speed lines, and spark/smoke particles.
 */
import { clamp, exponentialFog, lerp, lerpRgb } from '../core/color.mjs';
import { ROAD_WIDTH, SEGMENT_LENGTH } from '../data/tracks.mjs';
import {
  NITRO_FLAME_FRAMES,
  PLAYER_SPRITES,
  PROP_SPRITES,
  RIVAL_SPRITE,
  blitSprite,
} from './sprites.mjs';

export const DRAW_DISTANCE = 140;
export const CAMERA_HEIGHT = 1000;
export const BASE_CAMERA_DEPTH = 0.84;
export const CAR_WORLD_WIDTH = 520;

export function computeCarScreenWidth(canvasWidth, scale) {
  return CAR_WORLD_WIDTH * scale * canvasWidth * 0.5;
}

const _tmpRgbA = [0, 0, 0];
const _tmpRgbB = [0, 0, 0];
const _tmpRgbC = [0, 0, 0];
const _tmpRgbD = [0, 0, 0];
const _tmpRgbE = [0, 0, 0];

function projectPoint(p, cameraX, cameraY, cameraZ, cameraDepth, width, height, roadWidth) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;

  const cz = p.camera.z;
  if (cz <= 1) {
    p.screen.scale = 0;
    p.screen.x = width * 0.5;
    p.screen.y = height;
    p.screen.w = 0;
    return false;
  }

  const scale = cameraDepth / cz;
  p.screen.scale = scale;
  p.screen.x = width * 0.5 + scale * p.camera.x * width * 0.5;
  p.screen.y = height * 0.5 - scale * p.camera.y * height * 0.5;
  p.screen.w = scale * roadWidth * width * 0.5;
  return true;
}

function drawSkyAndHorizon(canvas, theme, skyOffset, hillOffset, horizonY, timeSec) {
  const w = canvas.width;
  const h = canvas.height;
  const hy = clamp(Math.floor(horizonY), Math.floor(h * 0.2), Math.floor(h * 0.78));

  // Multi-stop vertical sky gradient
  for (let y = 0; y <= hy; y++) {
    const t = hy > 0 ? y / hy : 0;
    if (t < 0.55) {
      lerpRgb(theme.skyTop, theme.skyMid, t / 0.55, _tmpRgbA);
    } else {
      lerpRgb(theme.skyMid, theme.skyBottom, (t - 0.55) / 0.45, _tmpRgbA);
    }
    canvas.fillHLine(0, w, y, _tmpRgbA[0], _tmpRgbA[1], _tmpRgbA[2]);
  }

  // Subtle retro sun / moon disc
  const sunParallax = ((skyOffset * 0.65) % 1 + 1) % 1;
  const sx = ((theme.sunX - sunParallax + 1.5) % 1) * w;
  const sy = hy * theme.sunHeight;
  const sunR = Math.max(4, Math.floor(Math.min(w * 0.08, hy * 0.34)));

  for (let dy = -sunR - 3; dy <= sunR + 3; dy++) {
    const py = Math.floor(sy + dy);
    if (py < 0 || py >= hy) continue;
    for (let dx = -sunR - 3; dx <= sunR + 3; dx++) {
      const px = Math.floor(sx + dx);
      if (px < 0 || px >= w) continue;
      const dist = Math.hypot(dx, dy);
      if (dist <= sunR) {
        // SNES sunset horizontal scanline bands on coast/sahara suns
        if (theme.horizonType === 'coast' && dy > sunR * 0.15 && (py & 1) === 0) {
          continue;
        }
        canvas.setPixel(px, py, theme.sunColor[0], theme.sunColor[1], theme.sunColor[2]);
      } else if (dist <= sunR + 3) {
        const gAlpha = 0.25 * (1 - (dist - sunR) / 3);
        canvas.blendPixel(px, py, theme.sunGlow[0], theme.sunGlow[1], theme.sunGlow[2], gAlpha);
      }
    }
  }

  // Twinkling stars for night track (Tokyo)
  if (theme.stars) {
    for (let i = 0; i < 38; i++) {
      const fx = ((i * 73.13 + skyOffset * 280) % w + w) % w;
      const fy = Math.floor(((i * 29.7) % Math.max(1, Math.floor(hy * 0.72))));
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 3.5 + i * 2.1);
      const b = Math.round(145 + 110 * twinkle);
      canvas.setPixel(fx, fy, b, b, Math.min(255, b + 12));
    }
  }

  // Distant parallax silhouette layer
  const farShift = skyOffset * 180;
  const nearShift = hillOffset * 240;
  for (let x = 0; x < w; x++) {
    const ux = (x + farShift) / w;
    let farH = 0;
    let nearH = 0;

    if (theme.horizonType === 'city') {
      const block = Math.floor(ux * 22);
      const hash = Math.abs(Math.sin(block * 12.9898) * 43758.5453) % 1;
      farH = Math.floor(hy * (0.14 + hash * 0.42));
      const nearBlock = Math.floor((x + nearShift) / Math.max(5, w / 26));
      const nh = Math.abs(Math.sin(nearBlock * 45.123) * 19283.4) % 1;
      nearH = Math.floor(hy * (0.08 + nh * 0.24));
    } else if (theme.horizonType === 'peaks') {
      farH = Math.floor(
        hy *
          (0.2 +
            0.28 * Math.abs(Math.sin(ux * Math.PI * 5.0 + 0.4)) +
            0.12 * Math.abs(Math.sin(ux * Math.PI * 11.0))),
      );
      nearH = Math.floor(
        hy * (0.09 + 0.14 * Math.abs(Math.sin(((x + nearShift) / w) * Math.PI * 7.0 + 1.2))),
      );
    } else if (theme.horizonType === 'pyramids') {
      const pPhase = (((ux * 4.5) % 1) + 1) % 1;
      const pyramid = pPhase < 0.36 ? 1 - Math.abs(pPhase - 0.18) / 0.18 : 0;
      farH = Math.floor(hy * (0.07 + 0.34 * pyramid + 0.04 * Math.sin(ux * Math.PI * 6)));
      nearH = Math.floor(hy * (0.06 + 0.06 * Math.sin(((x + nearShift) / w) * Math.PI * 5 + 0.7)));
    } else {
      // Coast cliffs / headlands
      farH = Math.floor(hy * (0.1 + 0.16 * Math.sin(ux * Math.PI * 4.0) + 0.08 * Math.cos(ux * Math.PI * 9.0)));
      nearH = Math.floor(hy * (0.06 + 0.07 * Math.sin(((x + nearShift) / w) * Math.PI * 6.0 + 1.5)));
    }

    const farTop = clamp(hy - farH, 0, hy);
    for (let y = farTop; y <= hy; y++) {
      if (theme.snowCap && y < farTop + Math.max(2, Math.floor(farH * 0.28))) {
        canvas.setPixel(x, y, theme.snowCap[0], theme.snowCap[1], theme.snowCap[2]);
      } else {
        canvas.setPixel(x, y, theme.mountainFar[0], theme.mountainFar[1], theme.mountainFar[2]);
      }
      // Subtle lit Tokyo skyscraper windows
      if (theme.horizonType === 'city' && y > farTop + 1 && (y & 3) === 0 && (Math.floor(x + farShift) & 3) === 1) {
        const winSeed = (Math.floor(x + farShift) * 17 + y * 31) & 15;
        if (winSeed < 4) {
          canvas.setPixel(x, y, 255, 224, 118);
        } else if (winSeed === 6) {
          canvas.setPixel(x, y, 64, 240, 255);
        } else if (winSeed === 9) {
          canvas.setPixel(x, y, 255, 78, 192);
        }
      }
    }

    const nearTop = clamp(hy - nearH, 0, hy);
    for (let y = nearTop; y <= hy; y++) {
      canvas.setPixel(x, y, theme.mountainNear[0], theme.mountainNear[1], theme.mountainNear[2]);
    }
  }

  // Coastal ocean shimmer strip right under horizon for Sunset Coast
  if (theme.ambientWater && hy < h - 2) {
    canvas.fillHLine(0, w, hy + 1, theme.ambientWater[0], theme.ambientWater[1], theme.ambientWater[2]);
  }
}

function drawParticles(canvas, particles) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.life <= 0) continue;
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    canvas.blendPixel(p.x, p.y, p.r, p.g, p.b, alpha);
    if (p.size > 1) {
      canvas.blendPixel(p.x + 1, p.y, p.r, p.g, p.b, alpha * 0.7);
    }
  }
}

function drawNitroSpeedLines(canvas, timeSec, intensity) {
  const w = canvas.width;
  const h = canvas.height;
  const count = Math.floor(8 + intensity * 12);
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const phase = ((timeSec * 3.8 + i * 0.37) % 1);
    const angle = (i / count - 0.5) * 0.9 + (side > 0 ? 0 : Math.PI);
    const r0 = Math.min(w, h) * (0.28 + phase * 0.38);
    const r1 = r0 + 8 + phase * 14;
    const cx = w * 0.5;
    const cy = h * 0.44;
    const x0 = cx + Math.cos(angle) * r0 * 1.45;
    const y0 = cy + Math.sin(angle) * r0 * 0.75;
    const x1 = cx + Math.cos(angle) * r1 * 1.45;
    const y1 = cy + Math.sin(angle) * r1 * 0.75;
    canvas.drawLine(x0, y0, x1, y1, 148, 244, 255);
  }
}

export function renderRaceView(canvas, race, timeSec = 0) {
  const w = canvas.width;
  const h = canvas.height;
  const { track, car } = race;
  const { segments, theme, trackLength } = track;
  const segCount = segments.length;

  const isNitro = race.nitroTimer > 0;
  const cameraDepth = isNitro ? BASE_CAMERA_DEPTH - 0.1 : BASE_CAMERA_DEPTH;

  const baseIdx = Math.floor(race.position / SEGMENT_LENGTH) % segCount;
  const baseSegment = segments[(baseIdx + segCount) % segCount];
  const basePercent = (race.position % SEGMENT_LENGTH) / SEGMENT_LENGTH;

  const playerWorldY =
    baseSegment.p1.world.y + (baseSegment.p2.world.y - baseSegment.p1.world.y) * basePercent;
  const playerIdx = Math.floor(((race.position + race.playerZ) % trackLength) / SEGMENT_LENGTH);
  const playerSegment = segments[(playerIdx + segCount) % segCount];
  const slope = (playerSegment.p2.world.y - playerSegment.p1.world.y) / SEGMENT_LENGTH;

  // Dynamic horizon shifts subtly with hill slope
  const horizonY = h * 0.44 + slope * h * 0.22;
  drawSkyAndHorizon(canvas, theme, race.skyOffset, race.hillOffset, horizonY, timeSec);

  // Fill lower background beneath horizon so no gaps appear on steep crests
  const fillStart = clamp(Math.floor(horizonY), 0, h);
  for (let y = fillStart; y < h; y++) {
    canvas.fillHLine(0, w, y, theme.grassDark[0], theme.grassDark[1], theme.grassDark[2]);
  }

  let maxy = h;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);

  const cameraX = race.playerX * ROAD_WIDTH;
  const cameraY = playerWorldY + CAMERA_HEIGHT;

  // Forward projection and road rasterization pass
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segIdx = (baseSegment.index + n) % segCount;
    const seg = segments[segIdx];
    const looped = seg.index < baseSegment.index;
    const camZ = race.position - (looped ? trackLength : 0);
    seg.clip = maxy;

    const ok1 = projectPoint(seg.p1, cameraX - x, cameraY, camZ, cameraDepth, w, h, ROAD_WIDTH);
    const ok2 = projectPoint(seg.p2, cameraX - x - dx, cameraY, camZ, cameraDepth, w, h, ROAD_WIDTH);

    x += dx;
    dx += seg.curve;

    if (!ok1 || !ok2) continue;
    if (seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;

    const y1 = Math.min(maxy, seg.p1.screen.y);
    const y2 = seg.p2.screen.y;
    const x1 = seg.p1.screen.x;
    const x2 = seg.p2.screen.x;
    const w1 = seg.p1.screen.w;
    const w2 = seg.p2.screen.w;

    const fog = exponentialFog(n / DRAW_DISTANCE * 100, theme.fogDensity);
    lerpRgb(theme.fog, seg.color.grass, fog, _tmpRgbA);
    lerpRgb(theme.fog, seg.color.road, fog, _tmpRgbB);
    lerpRgb(theme.fog, seg.color.rumble, fog, _tmpRgbC);

    // Grass / terrain full-width band
    const topBand = Math.max(0, Math.floor(y2));
    const botBand = Math.min(maxy, Math.ceil(y1));
    for (let py = topBand; py < botBand; py++) {
      canvas.fillHLine(0, w, py, _tmpRgbA[0], _tmpRgbA[1], _tmpRgbA[2]);
    }

    // Pit lane shoulder on the right side of the track
    if (seg.pitLane) {
      lerpRgb(theme.fog, theme.pitAsphalt, fog, _tmpRgbD);
      const r1 = x1 + w1 * 1.15;
      const r2 = x2 + w2 * 1.15;
      const p1 = x1 + w1 * 1.92;
      const p2 = x2 + w2 * 1.92;
      canvas.fillQuadBand(r1, p1, y1, r2, p2, y2, _tmpRgbD[0], _tmpRgbD[1], _tmpRgbD[2]);
      if (seg.color.lane) {
        lerpRgb(theme.fog, theme.pitLine, fog, _tmpRgbE);
        canvas.fillQuadBand(
          x1 + w1 * 1.1,
          x1 + w1 * 1.18,
          y1,
          x2 + w2 * 1.1,
          x2 + w2 * 1.18,
          y2,
          _tmpRgbE[0],
          _tmpRgbE[1],
          _tmpRgbE[2],
        );
      }
    }

    // Rumble strips
    const rW1 = w1 * 1.16;
    const rW2 = w2 * 1.16;
    canvas.fillTrapezoid(x1, rW1, y1, x2, rW2, y2, _tmpRgbC[0], _tmpRgbC[1], _tmpRgbC[2]);

    // Main asphalt road
    canvas.fillTrapezoid(x1, w1, y1, x2, w2, y2, _tmpRgbB[0], _tmpRgbB[1], _tmpRgbB[2]);

    // Checkered start / finish line
    if (seg.index >= 0 && seg.index <= 2) {
      const checks = 10;
      for (let c = 0; c < checks; c++) {
        const isWhite = (c + seg.index) % 2 === 0;
        const base = isWhite ? [246, 248, 250] : [22, 24, 30];
        lerpRgb(theme.fog, base, fog, _tmpRgbD);
        const f0 = -1 + (2 * c) / checks;
        const f1 = -1 + (2 * (c + 1)) / checks;
        canvas.fillQuadBand(
          x1 + w1 * f0,
          x1 + w1 * f1,
          y1,
          x2 + w2 * f0,
          x2 + w2 * f1,
          y2,
          _tmpRgbD[0],
          _tmpRgbD[1],
          _tmpRgbD[2],
        );
      }
    } else if (seg.color.lane) {
      // Crisp 3-lane dashed road markers
      lerpRgb(theme.fog, seg.color.lane, fog, _tmpRgbD);
      const l1 = w1 * 0.035;
      const l2 = w2 * 0.035;
      const lanePos1 = w1 * 0.34;
      const lanePos2 = w2 * 0.34;
      canvas.fillTrapezoid(x1 - lanePos1, l1, y1, x2 - lanePos2, l2, y2, _tmpRgbD[0], _tmpRgbD[1], _tmpRgbD[2]);
      canvas.fillTrapezoid(x1 + lanePos1, l1, y1, x2 + lanePos2, l2, y2, _tmpRgbD[0], _tmpRgbD[1], _tmpRgbD[2]);
    }

    maxy = Math.min(maxy, Math.ceil(y2));
  }

  // Back-to-front sprite & rival car rendering pass (with hill clipping)
  const frontRivals = [];
  const nearPropCutoff = race.playerZ * 0.65;
  const nearRivalCutoff = race.playerZ - 140;

  const drawRival = (rival, scale, screenX, screenY, clipY, fog) => {
    const spr = RIVAL_SPRITE;
    const destW = computeCarScreenWidth(w, scale);
    const destH = (destW * spr.h) / spr.w;
    const carX = screenX + scale * rival.offset * ROAD_WIDTH * w * 0.5;
    const destX = carX - destW * 0.5;
    const destY = screenY - destH;
    const overrides = {
      P: rival.palette.primary,
      S: rival.palette.shade,
      H: rival.palette.highlight,
      T: rival.palette.trim,
      L: rival.braking ? [255, 68, 52] : [182, 24, 28],
    };
    blitSprite(canvas, spr, destX, destY, destW, destH, clipY, overrides, theme.fog, fog);
  };

  for (let n = DRAW_DISTANCE - 1; n > 0; n--) {
    const segIdx = (baseSegment.index + n) % segCount;
    const seg = segments[segIdx];
    const p1 = seg.p1.screen;
    const p2 = seg.p2.screen;
    if (p1.scale <= 0) continue;

    const fog = exponentialFog((n / DRAW_DISTANCE) * 100, theme.fogDensity);

    // Roadside props (skip close segments so props don't blow up across the viewport)
    if (seg.p1.camera.z >= nearPropCutoff) {
      for (let s = 0; s < seg.sprites.length; s++) {
        const item = seg.sprites[s];
        const spr = PROP_SPRITES[item.type];
        if (!spr) continue;
        const destW = (spr.worldWidth * p1.scale * w) / 2;
        const destH = (destW * spr.h) / spr.w;
        const anchorX = p1.x + p1.scale * item.offset * ROAD_WIDTH * w * 0.5;
        const destX = anchorX - destW * 0.5;
        const destY = p1.y - destH;
        blitSprite(canvas, spr, destX, destY, destW, destH, seg.clip, null, theme.fog, fog);
      }
    }

    // Rival cars occupying this segment (interpolated between p1 and p2)
    for (let c = 0; c < seg.cars.length; c++) {
      const rival = seg.cars[c];
      const percent = (((rival.z % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
      const hasP2 = p2.scale > 0;
      const camZ = hasP2 ? lerp(seg.p1.camera.z, seg.p2.camera.z, percent) : seg.p1.camera.z;
      if (camZ < nearRivalCutoff) continue;

      const scale = hasP2 ? lerp(p1.scale, p2.scale, percent) : p1.scale;
      const screenX = hasP2 ? lerp(p1.x, p2.x, percent) : p1.x;
      const screenY = hasP2 ? lerp(p1.y, p2.y, percent) : p1.y;

      if (camZ < race.playerZ) {
        frontRivals.push({ rival, camZ, scale, screenX, screenY, clipY: seg.clip, fog });
      } else {
        drawRival(rival, scale, screenX, screenY, seg.clip, fog);
      }
    }
  }

  // Nitro speed lines around peripheral edges
  if (isNitro) {
    drawNitroSpeedLines(canvas, timeSec, clamp(race.nitroTimer / car.nitroDuration, 0.3, 1));
  }

  // Player car foreground sprite (uses BASE_CAMERA_DEPTH to match rivals & stay steady on Nitro)
  let steerKey = 'straight';
  if (race.steerVisual < -0.65) steerKey = 'hardLeft';
  else if (race.steerVisual < -0.18) steerKey = 'left';
  else if (race.steerVisual > 0.65) steerKey = 'hardRight';
  else if (race.steerVisual > 0.18) steerKey = 'right';

  const playerSpr = PLAYER_SPRITES[steerKey];
  const speedPct = race.speed / Math.max(1, race.baseMaxSpeed);
  const offRoad = Math.abs(race.playerX) > 1.0 && !playerSegment.pitLane;
  const bounceAmp = (offRoad ? 1.8 : 0.45) * speedPct;
  const bounce = Math.sin(timeSec * (offRoad ? 34 : 18)) * bounceAmp;

  const playerScale = BASE_CAMERA_DEPTH / race.playerZ;
  const carW = Math.max(16, Math.round(computeCarScreenWidth(w, playerScale)));
  const carH = Math.max(10, Math.round((carW * playerSpr.h) / playerSpr.w));
  const carX = Math.floor(w * 0.5 - carW * 0.5);
  const carY = Math.floor(h - carH - 2 + bounce);

  const playerOverrides = {
    P: car.palette.primary,
    S: car.palette.shade,
    H: car.palette.highlight,
    T: car.palette.trim,
    B: car.palette.accent,
    L: race.braking ? [255, 64, 48] : [170, 26, 26],
    K: Math.floor(race.position / 140) % 2 === 0 ? [38, 42, 48] : [16, 18, 22],
  };

  // Soft shadow beneath player car
  canvas.fillRect(carX + 2, carY + carH - 1, carW - 4, 2, 16, 16, 22);

  // Blit player car
  blitSprite(canvas, playerSpr, carX, carY, carW, carH, h, playerOverrides);

  // Twin flickering Nitro exhaust flames
  if (isNitro) {
    const flameSpr = NITRO_FLAME_FRAMES[Math.floor(timeSec * 24) % NITRO_FLAME_FRAMES.length];
    const fw = Math.round(carW * 0.72);
    const fh = Math.max(3, Math.round((fw * flameSpr.h) / flameSpr.w));
    blitSprite(canvas, flameSpr, w * 0.5 - fw * 0.5, carY + carH - 2, fw, fh, h);
  }

  // Overtaken rivals sliding past beside/slightly behind the player (far-to-near)
  if (frontRivals.length > 0) {
    frontRivals.sort((a, b) => b.camZ - a.camZ);
    for (let i = 0; i < frontRivals.length; i++) {
      const item = frontRivals[i];
      drawRival(item.rival, item.scale, item.screenX, item.screenY, item.clipY, item.fog);
    }
  }

  // Particle layer (sparks / dust / smoke)
  if (race.particles && race.particles.length > 0) {
    drawParticles(canvas, race.particles);
  }
}

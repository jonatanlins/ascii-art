/**
 * Rival AI creation, racing behavior, rubber-banding, and smart autopilot
 * (used for --demo, title background live race, and headless benchmarks/recordings).
 */
import { clamp } from '../core/color.mjs';
import { RIVAL_TEMPLATES } from '../data/cars.mjs';
import { SEGMENT_LENGTH } from '../data/tracks.mjs';
import { findSegmentAt } from './physics.mjs';

export function createRivals(track, difficulty, baseMaxSpeed, rng) {
  const rivals = [];
  for (let i = 0; i < RIVAL_TEMPLATES.length; i++) {
    const tpl = RIVAL_TEMPLATES[i];
    // Stagger grid cleanly ahead of the player so overtaking action starts immediately
    const gridRow = i + 1;
    const lane = i % 2 === 0 ? -0.45 : 0.45;
    const z = (gridRow * 460 + rng.range(120, 320)) % track.trackLength;
    rivals.push({
      id: i,
      name: tpl.name,
      palette: tpl.palette,
      skill: tpl.skill,
      z,
      totalDistance: z,
      offset: clamp(lane + rng.range(-0.12, 0.12), -0.82, 0.82),
      targetOffset: lane,
      speed: 0,
      maxSpeed: baseMaxSpeed * tpl.skill * difficulty.rivalSpeedMult,
      braking: false,
      segmentIndex: -1,
    });
  }
  return rivals;
}

export function rebuildSegmentCarBuckets(track, rivals) {
  const segs = track.segments;
  for (let i = 0; i < segs.length; i++) {
    if (segs[i].cars.length > 0) segs[i].cars.length = 0;
  }
  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    const seg = findSegmentAt(track, rv.z);
    rv.segmentIndex = seg.index;
    seg.cars.push(rv);
  }
}

export function stepRivals(race, dt) {
  const { track, rivals, difficulty, baseMaxSpeed } = race;
  const trackLen = track.trackLength;

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    const seg = findSegmentAt(track, rv.z);
    const aheadSeg = findSegmentAt(track, rv.z + SEGMENT_LENGTH * 8);

    // Gentle rubber-banding keeps pack competitive without feeling unfair
    const gap = race.totalDistance - rv.totalDistance;
    let rubber = 1.0;
    if (gap > 3500) rubber = 1.0 + difficulty.rubberBand;
    else if (gap < -4200) rubber = 1.0 - difficulty.rubberBand * 0.7;

    const curveMag = Math.max(Math.abs(seg.curve), Math.abs(aheadSeg.curve));
    const curveSlow = curveMag > 3.2 ? 0.84 : curveMag > 2.0 ? 0.92 : 1.0;
    const targetSpeed = rv.maxSpeed * rubber * curveSlow;

    if (rv.speed < targetSpeed) {
      rv.speed = Math.min(targetSpeed, rv.speed + baseMaxSpeed * 0.34 * dt);
      rv.braking = false;
    } else {
      rv.speed = Math.max(targetSpeed, rv.speed - baseMaxSpeed * 0.45 * dt);
      rv.braking = rv.speed > targetSpeed + baseMaxSpeed * 0.06;
    }

    // Slight lane weaving & overtaking around nearby rivals
    let steerAdjust = 0;
    for (let j = 0; j < rivals.length; j++) {
      if (i === j) continue;
      const other = rivals[j];
      let dz = other.z - rv.z;
      if (dz < -trackLen * 0.5) dz += trackLen;
      if (dz > 0 && dz < 720 && Math.abs(other.offset - rv.offset) < 0.42) {
        steerAdjust = other.offset > 0 ? -0.58 : 0.58;
        break;
      }
    }
    if (steerAdjust !== 0) {
      rv.targetOffset = clamp(steerAdjust, -0.78, 0.78);
    }
    rv.offset += (rv.targetOffset - rv.offset) * Math.min(1, dt * 1.4);

    // Advance rival along track
    const delta = rv.speed * dt;
    rv.z = (rv.z + delta) % trackLen;
    rv.totalDistance += delta;
  }

  rebuildSegmentCarBuckets(track, rivals);
}

/**
 * Smart autopilot driver for --demo, title background live race, and headless benchmarks.
 * Follows curves, overtakes rivals, uses Nitro on straights, and pits when fuel < 30%.
 */
export function computeAutopilotInput(race) {
  const { track } = race;
  const seg = findSegmentAt(track, race.position + race.playerZ);
  const lookNear = findSegmentAt(track, race.position + race.playerZ + SEGMENT_LENGTH * 5);
  const lookFar = findSegmentAt(track, race.position + race.playerZ + SEGMENT_LENGTH * 14);
  const trackLen = track.trackLength;

  // Decide desired lane
  let targetX = 0;

  // Pit stop strategy: duck right into Pit Lane when fuel is below 30% and approaching pit zone
  const segIdx = seg.index;
  const nearPitEntry = segIdx >= track.pitStart - 24 && segIdx <= track.pitEnd - 8;
  if (race.fuel < 30 && nearPitEntry) {
    targetX = 1.42;
  } else {
    // Overtake closest rival directly ahead
    const playerWorldZ = (race.position + race.playerZ) % trackLen;
    let closestDz = Infinity;
    let blockCar = null;
    for (let i = 0; i < race.rivals.length; i++) {
      const rv = race.rivals[i];
      let dz = rv.z - playerWorldZ;
      if (dz < -trackLen * 0.5) dz += trackLen;
      if (dz > 80 && dz < 1450 && Math.abs(rv.offset - race.playerX) < 0.48 && dz < closestDz) {
        closestDz = dz;
        blockCar = rv;
      }
    }
    if (blockCar) {
      targetX = blockCar.offset >= 0 ? -0.58 : 0.58;
    } else if (Math.abs(lookNear.curve) > 1.8) {
      // Gently hug inside apex on curves
      targetX = clamp(lookNear.curve * 0.08, -0.45, 0.45);
    }
  }

  // Compensate for centrifugal drift on curves
  const curveComp = seg.curve * 0.125;
  const steer = clamp((targetX - race.playerX) * 2.4 + curveComp, -1, 1);

  // Fire Nitro on straight sections once up to speed
  const isStraight = Math.abs(lookNear.curve) < 1.2 && Math.abs(lookFar.curve) < 1.6;
  const nitro =
    isStraight &&
    race.nitroCharges > 0 &&
    race.nitroTimer <= 0 &&
    race.fuel > 32 &&
    race.speed > race.baseMaxSpeed * 0.6 &&
    race.lapTime > 2.2;

  return {
    steer,
    gas: true,
    brake: false,
    nitro,
    shiftUp: false,
    shiftDown: false,
    toggleAutoGas: false,
    toggleGearbox: false,
    pause: false,
    restart: false,
  };
}

/**
 * Arcade Top Gear physics: acceleration, 5-speed transmission, Nitro surge,
 * fuel consumption, Pit Lane refueling, limp mode, slipstream drafting, and collisions.
 */
import { clamp } from '../core/color.mjs';
import { SEGMENT_LENGTH } from '../data/tracks.mjs';
import { PROP_SPRITES } from '../engine/sprites.mjs';

export const GEAR_RATIOS = [
  { maxPct: 0.25, accel: 1.55 }, // 1st
  { maxPct: 0.46, accel: 1.32 }, // 2nd
  { maxPct: 0.68, accel: 1.1 },  // 3rd
  { maxPct: 0.88, accel: 0.9 },  // 4th
  { maxPct: 1.0, accel: 0.72 },  // 5th
];

export function findSegmentAt(track, z) {
  const n = track.segments.length;
  const wrapped = ((z % track.trackLength) + track.trackLength) % track.trackLength;
  const idx = Math.floor(wrapped / SEGMENT_LENGTH) % n;
  return track.segments[idx];
}

function spawnParticles(race, count, r, g, b, spread = 24, life = 0.35) {
  if (!race.particles) return;
  const cx = race.canvasWidth * 0.5;
  const cy = race.canvasHeight - 10;
  for (let i = 0; i < count; i++) {
    race.particles.push({
      x: cx + (Math.random() - 0.5) * spread,
      y: cy + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 80,
      vy: -20 - Math.random() * 55,
      r,
      g,
      b,
      life,
      maxLife: life,
      size: Math.random() > 0.45 ? 2 : 1,
    });
  }
  if (race.particles.length > 90) {
    race.particles.splice(0, race.particles.length - 90);
  }
}

export function stepPlayerPhysics(race, input, dt) {
  const { track, car } = race;
  const playerSeg = findSegmentAt(track, race.position + race.playerZ);
  const baseMax = race.baseMaxSpeed;
  const baseAccel = race.baseAccel;
  const steerDir = clamp(input.steer || 0, -1, 1);

  // Smooth visual tilt for coupe sprite banking
  race.steerVisual += (steerDir - race.steerVisual) * Math.min(1, dt * 12);

  // Handle gearbox toggle
  if (input.toggleGearbox) {
    race.manualGearbox = !race.manualGearbox;
    race.setAlert(race.manualGearbox ? 'GEARBOX: MANUAL' : 'GEARBOX: AUTO', [255, 224, 96], 1.4);
  }

  // Handle manual shifts
  if (race.manualGearbox) {
    if (input.shiftUp && race.gear < 5) {
      // Reward shifting in sweet spot (0.76 - 0.96 RPM)
      if (race.rpm >= 0.76 && race.rpm <= 0.96) {
        race.speed = Math.min(baseMax * 1.45, race.speed + baseMax * 0.03);
        race.setAlert('PERFECT SHIFT!', [86, 255, 148], 0.9);
      }
      race.gear++;
    } else if (input.shiftDown && race.gear > 1) {
      race.gear--;
    }
  }

  // Nitro trigger
  if (input.nitro && race.nitroCharges > 0 && race.nitroTimer <= 0 && race.fuel > 0) {
    race.nitroCharges--;
    race.nitroTimer = car.nitroDuration;
    race.setAlert('NITRO BOOST!', [72, 240, 255], 1.8);
    spawnParticles(race, 12, 92, 238, 255, 28, 0.4);
  }

  const isNitro = race.nitroTimer > 0;
  if (isNitro) {
    race.nitroTimer = Math.max(0, race.nitroTimer - dt);
  }

  // Pit lane detection (right shoulder)
  const inPitLane = playerSeg.pitLane && race.playerX >= 1.0 && race.playerX <= 1.85;
  race.inPitLane = inPitLane;
  const offRoad = Math.abs(race.playerX) > 1.0 && !inPitLane;

  // Slipstream drafting behind a close rival ahead
  let drafting = false;
  if (!inPitLane && !offRoad && race.speed > baseMax * 0.45) {
    const playerWorldZ = (race.position + race.playerZ) % track.trackLength;
    for (let i = 0; i < race.rivals.length; i++) {
      const rv = race.rivals[i];
      let dz = rv.z - playerWorldZ;
      if (dz < -track.trackLength * 0.5) dz += track.trackLength;
      if (dz > 260 && dz < 1650 && Math.abs(rv.offset - race.playerX) < 0.34) {
        drafting = true;
        break;
      }
    }
  }
  race.drafting = drafting;

  // Active top speed envelope
  let maxSpeed = baseMax;
  if (isNitro) {
    maxSpeed *= car.nitroPower;
  } else if (drafting) {
    maxSpeed *= 1.08;
    if (!race.alertText) {
      race.setAlert('SLIPSTREAM!', [152, 232, 255], 0.5);
    }
  }

  if (inPitLane) {
    maxSpeed = Math.min(maxSpeed, baseMax * 0.44);
  }
  if (race.fuel <= 0) {
    // Limp mode so player can still crawl to Pit Lane
    maxSpeed = Math.min(maxSpeed, baseMax * 0.24);
  }

  // Current gear ratio & RPM
  const gearInfo = GEAR_RATIOS[race.gear - 1];
  const gearMaxSpeed = maxSpeed * (isNitro ? Math.min(1.05, gearInfo.maxPct + 0.08) : gearInfo.maxPct);
  const speedPct = clamp(race.speed / Math.max(1, baseMax), 0, 1.5);

  // Longitudinal speed integration
  race.braking = Boolean(input.brake);
  if (input.brake) {
    race.speed -= baseAccel * 1.65 * dt;
    if (race.speed > baseMax * 0.3 && Math.random() > 0.55) {
      spawnParticles(race, 1, 210, 210, 218, 22, 0.22);
    }
  } else if (input.gas) {
    if (race.speed < maxSpeed) {
      const accelFactor = race.speed < gearMaxSpeed ? gearInfo.accel : 0.2;
      const nitroBoost = isNitro ? 1.85 : 1.0;
      race.speed = Math.min(maxSpeed, race.speed + baseAccel * accelFactor * nitroBoost * dt);
    }
  } else {
    // Natural coasting drag
    race.speed -= baseAccel * 0.35 * dt;
  }

  // Off-road drag penalty (exempt in Pit Lane!)
  if (offRoad) {
    const offRoadLimit = baseMax * 0.48 * car.offRoadGrip;
    if (race.speed > offRoadLimit) {
      race.speed -= baseAccel * (1.35 / car.offRoadGrip) * dt;
    }
    if (race.speed > baseMax * 0.2 && Math.random() > 0.5) {
      spawnParticles(race, 2, 192, 162, 118, 26, 0.25);
    }
  }

  // Soft speed cap deceleration (e.g., entering pit lane or coming off Nitro)
  if (race.speed > maxSpeed) {
    race.speed = Math.max(maxSpeed, race.speed - baseAccel * 0.95 * dt);
  }
  race.speed = clamp(race.speed, 0, baseMax * 1.5);

  // Automatic 5-speed shifting
  if (!race.manualGearbox) {
    const normSpeed = race.speed / Math.max(1, isNitro ? baseMax * car.nitroPower : baseMax);
    let targetGear = 1;
    for (let g = 0; g < GEAR_RATIOS.length; g++) {
      if (normSpeed > GEAR_RATIOS[g].maxPct - 0.04 && g < GEAR_RATIOS.length - 1) {
        targetGear = g + 2;
      }
    }
    race.gear = targetGear;
  }

  // Compute RPM indicator (0..1)
  const prevGearPct = race.gear === 1 ? 0 : GEAR_RATIOS[race.gear - 2].maxPct * 0.65;
  const curGearPct = GEAR_RATIOS[race.gear - 1].maxPct;
  const denom = Math.max(0.12, curGearPct - prevGearPct);
  race.rpm = clamp((race.speed / Math.max(1, baseMax) - prevGearPct) / denom, 0.08, 1.0);

  // Lateral steering + centrifugal curve push (calibrated for comfortable arcade feel)
  const steerSpeed = (dt * 2.25 * car.handling) * (0.28 + 0.72 * Math.min(1, speedPct));
  race.playerX += steerDir * steerSpeed;

  const dx = (race.speed * dt) / SEGMENT_LENGTH;
  const centrifugal = 0.28;
  race.playerX -= dt * centrifugal * Math.min(1.3, speedPct) * playerSeg.curve;
  race.playerX = clamp(race.playerX, -2.15, 2.15);

  // Parallax horizon offsets
  race.skyOffset = (race.skyOffset + playerSeg.curve * dx * 0.0018) % 1;
  race.hillOffset = (race.hillOffset + playerSeg.curve * dx * 0.0036) % 1;

  // Fuel consumption & Pit Lane refueling
  if (inPitLane) {
    const prevFuel = race.fuel;
    race.fuel = clamp(race.fuel + 45 * dt, 0, 100);
    if (prevFuel < 99.5) {
      race.setAlert('PIT LANE — REFUELING', [76, 255, 138], 0.45);
    }
  } else {
    // Calibrated so a full lap burns ~37-42% on standard car, rewarding pit strategy
    const throttleBurn = input.gas ? 1.0 : 0.22;
    const nitroBurn = isNitro ? 1.45 : 1.0;
    const baseBurnPerSec = 1.02 * car.fuelRate;
    race.fuel = clamp(race.fuel - baseBurnPerSec * throttleBurn * nitroBurn * (0.35 + speedPct * 0.85) * dt, 0, 100);
    if (race.fuel <= 0) {
      race.setAlert('OUT OF FUEL! LIMP MODE', [255, 68, 68], 0.8);
    } else if (race.fuel <= 25 && !race.alertText) {
      race.setAlert('LOW FUEL! PIT RIGHT ->', [255, 178, 52], 0.9);
    }
  }

  // Cooldown for collisions
  if (race.collisionCooldown > 0) {
    race.collisionCooldown = Math.max(0, race.collisionCooldown - dt);
  }

  // Rival car bumper collisions
  const playerWorldZ = (race.position + race.playerZ) % track.trackLength;
  if (race.collisionCooldown <= 0) {
    for (let i = 0; i < race.rivals.length; i++) {
      const rv = race.rivals[i];
      let dz = Math.abs(rv.z - playerWorldZ);
      if (dz > track.trackLength * 0.5) dz = track.trackLength - dz;
      if (dz < 175 && Math.abs(rv.offset - race.playerX) < 0.27) {
        if (race.speed > rv.speed * 0.85) {
          race.speed = Math.max(baseMax * 0.25, rv.speed * 0.72);
        } else {
          race.speed *= 0.75;
        }
        const pushDir = race.playerX >= rv.offset ? 1 : -1;
        race.playerX = clamp(race.playerX + pushDir * 0.22, -2.15, 2.15);
        race.collisionCooldown = 0.35;
        race.setAlert('CONTACT!', [255, 104, 64], 0.65);
        spawnParticles(race, 10, 255, 224, 96, 30, 0.32);
        break;
      }
    }
  }

  // Solid roadside prop collisions (off-road only)
  if (race.collisionCooldown <= 0 && offRoad && playerSeg.sprites.length > 0) {
    for (let i = 0; i < playerSeg.sprites.length; i++) {
      const sp = playerSeg.sprites[i];
      if (!sp.solid) continue;
      const meta = PROP_SPRITES[sp.type];
      const hitHalf = meta ? (meta.worldWidth / 2000) * 0.42 : 0.22;
      if (Math.abs(race.playerX - sp.offset) < hitHalf + 0.16) {
        race.speed = baseMax * 0.18;
        race.playerX = clamp(race.playerX + (sp.offset > 0 ? -0.3 : 0.3), -1.8, 1.8);
        race.collisionCooldown = 0.45;
        race.setAlert('CRASH!', [255, 62, 62], 0.75);
        spawnParticles(race, 14, 255, 168, 56, 32, 0.38);
        break;
      }
    }
  }

  // Advance track position & handle lap crossings
  const prevPos = race.position;
  const deltaZ = race.speed * dt;
  race.position += deltaZ;
  race.totalDistance += deltaZ;

  // Update peak speed telemetry
  const kmh = Math.round((race.speed / Math.max(1, baseMax)) * car.displayTopKmh);
  if (kmh > race.peakKmh) race.peakKmh = kmh;

  // Lap wrap check
  if (race.position >= track.trackLength) {
    race.position -= track.trackLength;
    race.onLapComplete();
  } else if (race.position < 0) {
    race.position += track.trackLength;
  }

  // Update subtle curve-ahead warning banner when approaching sharp turn
  if (!race.alertText && prevPos >= 0) {
    const lookSeg = findSegmentAt(track, race.position + race.playerZ + SEGMENT_LENGTH * 18);
    if (lookSeg.curve >= 3.6) {
      race.curveWarning = 'SHARP RIGHT >>>';
    } else if (lookSeg.curve <= -3.6) {
      race.curveWarning = '<<< SHARP LEFT';
    } else {
      race.curveWarning = '';
    }
  } else {
    race.curveWarning = '';
  }
}

/**
 * RaceSession state machine managing countdown, live racing, telemetry,
 * particle effects, lap timing, standings, and Grand Prix results.
 */
import { createRng } from '../core/prng.mjs';
import { getCarById, getDifficultyById } from '../data/cars.mjs';
import { buildTrack } from '../data/tracks.mjs';
import { computeAutopilotInput, createRivals, rebuildSegmentCarBuckets, stepRivals } from './ai.mjs';
import { stepPlayerPhysics } from './physics.mjs';

export const BASE_MAX_SPEED = 11600;
export const BASE_ACCEL = 4200;
export const PLAYER_Z = 840;

export class RaceSession {
  constructor({
    trackId = 'coast',
    carId = 'crimson',
    difficultyId = 'pro',
    seed = 42,
    manualGearbox = false,
    autopilot = false,
    skipCountdown = false,
  } = {}) {
    this.seed = seed;
    this.rng = createRng(seed);
    this.car = getCarById(carId);
    this.difficulty = getDifficultyById(difficultyId);
    this.track = buildTrack(trackId, seed);
    this.manualGearbox = manualGearbox;
    this.autopilot = autopilot;

    this.baseMaxSpeed = BASE_MAX_SPEED * this.car.maxSpeedMult;
    this.baseAccel = BASE_ACCEL * this.car.accelMult;
    this.playerZ = PLAYER_Z;

    this.canvasWidth = 120;
    this.canvasHeight = 40;

    this.state = skipCountdown ? 'racing' : 'countdown';
    this.countdownTimer = skipCountdown ? 0 : 3.2;
    this.lastCountdownBeat = -1;

    this.position = 0;
    this.totalDistance = 0;
    this.playerX = 0;
    this.speed = 0;
    this.gear = 1;
    this.rpm = 0.08;
    this.steerVisual = 0;
    this.braking = false;
    this.drafting = false;
    this.inPitLane = false;

    this.fuel = 100;
    this.nitroCharges = 3;
    this.nitroTimer = 0;
    this.collisionCooldown = 0;

    this.skyOffset = 0;
    this.hillOffset = 0;

    this.lap = 1;
    this.lapTime = 0;
    this.bestLap = Infinity;
    this.totalTime = 0;
    this.peakKmh = 0;
    this.finalPosition = 1;

    this.alertText = '';
    this.alertColor = [255, 224, 96];
    this.alertTimer = 0;
    this.curveWarning = '';
    this.particles = [];

    this.rivals = createRivals(this.track, this.difficulty, this.baseMaxSpeed, this.rng);
    rebuildSegmentCarBuckets(this.track, this.rivals);
  }

  setAlert(text, color = [255, 224, 96], duration = 1.5) {
    this.alertText = text;
    this.alertColor = color;
    this.alertTimer = duration;
  }

  getDisplayKmh() {
    return Math.round((this.speed / Math.max(1, this.baseMaxSpeed)) * this.car.displayTopKmh);
  }

  getPosition() {
    let rank = 1;
    for (let i = 0; i < this.rivals.length; i++) {
      if (this.rivals[i].totalDistance > this.totalDistance) rank++;
    }
    return rank;
  }

  getStandings() {
    const entries = [
      {
        name: `YOU (${this.car.name.toUpperCase()})`,
        isPlayer: true,
        distance: this.totalDistance,
      },
      ...this.rivals.map((rv) => ({
        name: rv.name,
        isPlayer: false,
        distance: rv.totalDistance,
      })),
    ];
    entries.sort((a, b) => b.distance - a.distance);
    return entries;
  }

  onLapComplete() {
    if (this.lapTime < this.bestLap && this.lapTime > 1) {
      this.bestLap = this.lapTime;
    }
    this.lapTime = 0;
    if (this.lap >= this.track.laps) {
      this.state = 'finished';
      this.finalPosition = this.getPosition();
      this.setAlert('FINISH!', [255, 228, 72], 4.0);
    } else {
      this.lap++;
      if (this.lap === this.track.laps) {
        this.setAlert('FINAL LAP!', [255, 214, 48], 2.4);
      } else {
        this.setAlert(`LAP ${this.lap}/${this.track.laps}`, [116, 232, 255], 1.8);
      }
    }
  }

  stepParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
  }

  step(dt, input = null) {
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    if (clampedDt <= 0) return;

    if (this.alertTimer > 0) {
      this.alertTimer = Math.max(0, this.alertTimer - clampedDt);
      if (this.alertTimer === 0) this.alertText = '';
    }

    this.stepParticles(clampedDt);

    if (this.state === 'countdown') {
      this.countdownTimer = Math.max(0, this.countdownTimer - clampedDt);
      if (this.countdownTimer <= 0) {
        this.state = 'racing';
        this.setAlert('GO!', [86, 255, 132], 1.1);
      }
      // Subtle revving RPM during countdown
      this.rpm = 0.25 + 0.14 * Math.sin(this.countdownTimer * 18);
      return;
    }

    if (this.state === 'finished') {
      // Coast gently after crossing the finish line
      this.speed = Math.max(0, this.speed - this.baseAccel * 0.45 * clampedDt);
      const deltaZ = this.speed * clampedDt;
      this.position = (this.position + deltaZ) % this.track.trackLength;
      this.totalDistance += deltaZ;
      stepRivals(this, clampedDt);
      return;
    }

    this.totalTime += clampedDt;
    this.lapTime += clampedDt;

    const activeInput = this.autopilot || !input ? computeAutopilotInput(this) : input;
    stepPlayerPhysics(this, activeInput, clampedDt);
    stepRivals(this, clampedDt);
  }
}

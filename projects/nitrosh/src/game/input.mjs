/**
 * Terminal-friendly input controller with two-stage hold-decay steering,
 * instant counter-steer reversal, Auto-Throttle toggle, and one-shot actions.
 */
export class InputController {
  constructor({ autoGas = true } = {}) {
    this.autoGas = autoGas;
    this.leftTimer = 0;
    this.rightTimer = 0;
    this.leftDecay = 0;
    this.rightDecay = 0;
    this.lastSteerDir = 0;
    this.lastSteerStamp = -10;
    this.brakeTimer = 0;
    this.gasTimer = 0;
    this.clock = 0;

    this.pending = {
      nitro: false,
      shiftUp: false,
      shiftDown: false,
      toggleAutoGas: false,
      toggleGearbox: false,
      pause: false,
      restart: false,
    };
  }

  resetTimers() {
    this.leftTimer = 0;
    this.rightTimer = 0;
    this.leftDecay = 0;
    this.rightDecay = 0;
    this.brakeTimer = 0;
    this.gasTimer = 0;
    for (const k of Object.keys(this.pending)) {
      this.pending[k] = false;
    }
  }

  handleKey(key) {
    const name = key.name;
    const ch = (key.ch || '').toLowerCase();

    // Steering with instant counter-steer & repeat-aware hold duration
    if (name === 'left' || ch === 'a') {
      const isRepeat = this.lastSteerDir === -1 && this.clock - this.lastSteerStamp < 0.28;
      this.rightTimer = 0;
      this.rightDecay = 0;
      this.leftTimer = isRepeat ? 0.13 : 0.2;
      this.leftDecay = 0.14;
      this.lastSteerDir = -1;
      this.lastSteerStamp = this.clock;
      return;
    }

    if (name === 'right' || ch === 'd') {
      const isRepeat = this.lastSteerDir === 1 && this.clock - this.lastSteerStamp < 0.28;
      this.leftTimer = 0;
      this.leftDecay = 0;
      this.rightTimer = isRepeat ? 0.13 : 0.2;
      this.rightDecay = 0.14;
      this.lastSteerDir = 1;
      this.lastSteerStamp = this.clock;
      return;
    }

    if (name === 'down' || ch === 's') {
      this.brakeTimer = 0.26;
      this.gasTimer = 0;
      return;
    }

    if (name === 'up' || ch === 'w') {
      this.brakeTimer = 0;
      this.gasTimer = 0.3;
      return;
    }

    if (name === 'space' || ch === 'n') {
      this.pending.nitro = true;
      return;
    }

    if (ch === 'x' || ch === 'e') {
      this.pending.shiftUp = true;
      return;
    }

    if (ch === 'z' || ch === 'c') {
      this.pending.shiftDown = true;
      return;
    }

    if (ch === 't') {
      this.autoGas = !this.autoGas;
      this.pending.toggleAutoGas = true;
      return;
    }

    if (ch === 'g') {
      this.pending.toggleGearbox = true;
      return;
    }

    if (ch === 'p') {
      this.pending.pause = true;
      return;
    }

    if (ch === 'r') {
      this.pending.restart = true;
    }
  }

  sample(dt) {
    this.clock += dt;

    let steer = 0;
    if (this.leftTimer > 0) {
      steer = -1;
      this.leftTimer = Math.max(0, this.leftTimer - dt);
    } else if (this.leftDecay > 0) {
      steer = -(this.leftDecay / 0.14);
      this.leftDecay = Math.max(0, this.leftDecay - dt);
    } else if (this.rightTimer > 0) {
      steer = 1;
      this.rightTimer = Math.max(0, this.rightTimer - dt);
    } else if (this.rightDecay > 0) {
      steer = this.rightDecay / 0.14;
      this.rightDecay = Math.max(0, this.rightDecay - dt);
    }

    const brake = this.brakeTimer > 0;
    if (this.brakeTimer > 0) this.brakeTimer = Math.max(0, this.brakeTimer - dt);

    const manualGas = this.gasTimer > 0;
    if (this.gasTimer > 0) this.gasTimer = Math.max(0, this.gasTimer - dt);

    const gas = !brake && (this.autoGas || manualGas);

    const out = {
      steer,
      gas,
      brake,
      nitro: this.pending.nitro,
      shiftUp: this.pending.shiftUp,
      shiftDown: this.pending.shiftDown,
      toggleAutoGas: this.pending.toggleAutoGas,
      toggleGearbox: this.pending.toggleGearbox,
      pause: this.pending.pause,
      restart: this.pending.restart,
    };

    this.pending.nitro = false;
    this.pending.shiftUp = false;
    this.pending.shiftDown = false;
    this.pending.toggleAutoGas = false;
    this.pending.toggleGearbox = false;
    this.pending.pause = false;
    this.pending.restart = false;

    return out;
  }
}

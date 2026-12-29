import { clamp } from '../utils/math.js';

export const STABILITY_BONUS_POINTS = 10;
export const CARGO_FAIL_PENALTY = 75;

/**
 * Monitors suspended cargo stability continuously from swing angle, angular velocity,
 * crane speed, and braking state. Directly drives HUD feedback, careful transport
 * score bonuses, warning messages, and critical cargo failure drops.
 */
export class CargoStabilitySystem {
  constructor() {
    this.stability = 100;
    this.zone = 'STABLE'; // 'STABLE' | 'MODERATE' | 'DANGER'
    this.lastWarnZone = 'STABLE';

    // Critical failure grace window
    this.criticalThreshold = 18;
    this.criticalDuration = 1.25; // seconds below threshold triggers drop
    this.criticalTimer = 0;

    // Careful transport reward timer
    this.steadyBonusInterval = 2.5;
    this.steadyBonusTimer = 0;

    // Cooldown so warnings don't spam on threshold jitter
    this.warningCooldown = 0;
  }

  reset() {
    this.stability = 100;
    this.zone = 'STABLE';
    this.lastWarnZone = 'STABLE';
    this.criticalTimer = 0;
    this.steadyBonusTimer = 0;
    this.warningCooldown = 0;
  }

  getColor() {
    if (this.zone === 'DANGER') return '#ff5b4d';
    if (this.zone === 'MODERATE') return '#f5b041';
    return '#3ecf8e';
  }

  getCriticalProgress() {
    return clamp(this.criticalTimer / this.criticalDuration, 0, 1);
  }

  /**
   * Update stability percentage, warning events, careful transport bonus,
   * and critical failure trigger.
   *
   * @param {number} dt
   * @param {object} params
   * @param {boolean} params.hasCargo
   * @param {number} params.swingAngleDeg
   * @param {number} params.angularVelocity
   * @param {number} params.speedRatio - |vx| / maxSpeed (0..1)
   * @param {boolean} params.isBraking
   * @returns {{
   *   stability: number,
   *   zone: 'STABLE'|'MODERATE'|'DANGER',
   *   color: string,
   *   criticalProgress: number,
   *   events: { warnModerate: boolean, warnDanger: boolean, steadyBonus: boolean, cargoFailed: boolean }
   * }}
   */
  update(dt, { hasCargo = false, swingAngleDeg = 0, angularVelocity = 0, speedRatio = 0, isBraking = false } = {}) {
    const events = {
      warnModerate: false,
      warnDanger: false,
      steadyBonus: false,
      cargoFailed: false,
    };

    if (this.warningCooldown > 0) {
      this.warningCooldown = Math.max(0, this.warningCooldown - dt);
    }

    // When no cargo is attached, recover smoothly to 100% stable
    if (!hasCargo) {
      this.stability += (100 - this.stability) * Math.min(1, dt * 6);
      this.zone = 'STABLE';
      this.lastWarnZone = 'STABLE';
      this.criticalTimer = 0;
      this.steadyBonusTimer = 0;
      return {
        stability: this.stability,
        zone: this.zone,
        color: this.getColor(),
        criticalProgress: 0,
        events,
      };
    }

    // Compute instantaneous stability penalty from swing, speed, and braking
    const absAngle = Math.abs(swingAngleDeg);
    const absAngVel = Math.abs(angularVelocity);

    const anglePenalty = Math.pow(clamp(absAngle / 28, 0, 1.35), 1.35) * 68;
    const motionPenalty = clamp(absAngVel / 2.6, 0, 1.2) * 26;
    const brakePenalty = isBraking ? 14 : 0;
    const speedPenalty = speedRatio > 0.72 ? (speedRatio - 0.72) * 28 : 0;

    const targetStability = clamp(100 - anglePenalty - motionPenalty - brakePenalty - speedPenalty, 0, 100);

    // Responsive drop, smoother recovery
    const rate = targetStability < this.stability ? 8.5 : 3.2;
    this.stability = clamp(
      this.stability + (targetStability - this.stability) * Math.min(1, dt * rate),
      0,
      100
    );

    // Classify visual zone
    const prevZone = this.zone;
    if (this.stability < 35) {
      this.zone = 'DANGER';
    } else if (this.stability < 70) {
      this.zone = 'MODERATE';
    } else {
      this.zone = 'STABLE';
    }

    // Emit one-shot warnings on escalation (with cooldown)
    if (this.warningCooldown <= 0) {
      if (this.zone === 'DANGER' && prevZone !== 'DANGER') {
        events.warnDanger = true;
        this.warningCooldown = 2.0;
      } else if (this.zone === 'MODERATE' && prevZone === 'STABLE') {
        events.warnModerate = true;
        this.warningCooldown = 2.2;
      }
    }

    // Critical failure grace timer
    if (this.stability < this.criticalThreshold) {
      this.criticalTimer += dt;
      if (this.criticalTimer >= this.criticalDuration) {
        events.cargoFailed = true;
        this.criticalTimer = 0;
        this.steadyBonusTimer = 0;
      }
    } else {
      this.criticalTimer = Math.max(0, this.criticalTimer - dt * 1.6);
    }

    // Reward careful transportation (steady motion while keeping stability >= 82%)
    if (speedRatio >= 0.08 && this.stability >= 82 && !isBraking) {
      this.steadyBonusTimer += dt;
      if (this.steadyBonusTimer >= this.steadyBonusInterval) {
        this.steadyBonusTimer = 0;
        events.steadyBonus = true;
      }
    } else {
      this.steadyBonusTimer = Math.max(0, this.steadyBonusTimer - dt * 0.5);
    }

    return {
      stability: this.stability,
      zone: this.zone,
      color: this.getColor(),
      criticalProgress: this.getCriticalProgress(),
      events,
    };
  }
}

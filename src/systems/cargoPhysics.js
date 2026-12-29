import { clamp, radToDeg } from '../utils/math.js';

/**
 * Stable fixed-substep pendulum physics engine for suspended harbour crane cargo.
 *
 * Models:
 * - Gravity restoring torque:  -(g / L) * sin(theta)
 * - Crane inertia (accel/brake): -(a_x / L) * cos(theta)
 * - Cargo weight / momentum scaling
 * - Cable-length conservation effect when hoisting
 * - Secondary container tilt lag beneath the hoist slings
 * - Hard stability bounds (angle & angular velocity clamping, 120Hz sub-stepping)
 */
export class CargoPhysicsEngine {
  constructor() {
    // Tuned pixel-space physical constants
    this.gravity = 720;          // px/s²
    this.maxAngle = 0.56;        // ~32° realistic maximum swing
    this.maxAngularVelocity = 3.2; // rad/s safety clamp
    this.fixedSubStep = 1 / 120; // 120Hz internal step for numerical stability

    // Primary cable pendulum state (radians from vertical)
    this.angle = 0;
    this.angularVelocity = 0;

    // Secondary cargo body tilt lag (subtle inertia beneath twin slings)
    this.cargoTilt = 0;
    this.cargoTiltVelocity = 0;

    // Motion tracking for crane acceleration & hoist length changes
    this.lastVx = 0;
    this.lastCableLength = 0;
    this.elapsed = 0;
    this.initialized = false;
  }

  /**
   * Reset pendulum angles, angular velocities, and tracked motion state.
   */
  reset() {
    this.angle = 0;
    this.angularVelocity = 0;
    this.cargoTilt = 0;
    this.cargoTiltVelocity = 0;
    this.lastVx = 0;
    this.lastCableLength = 0;
    this.initialized = false;
  }

  /**
   * Current cable swing angle in degrees (useful for HUD telemetry).
   */
  get angleDegrees() {
    return radToDeg(this.angle);
  }

  /**
   * Advance the pendulum simulation using fixed sub-steps for stability.
   *
   * @param {number} dt - Clamped frame delta time (seconds).
   * @param {object} params
   * @param {number} params.vx - Crane horizontal velocity (px/s).
   * @param {number} params.cableLength - Current hoist cable length (px).
   * @param {number} [params.facing=1] - Crane facing direction (+1 or -1).
   * @param {number} [params.weightTons=0] - Attached cargo mass in metric tons (0 if empty hook).
   * @param {boolean} [params.isBraking=false] - True when crane is actively braking.
   */
  step(dt, { vx = 0, cableLength = 100, facing = 1, weightTons = 0, isBraking = false, windTorque = 0 } = {}) {
    if (dt <= 0) return;

    this.elapsed += dt;

    if (!this.initialized) {
      this.lastVx = vx;
      this.lastCableLength = cableLength;
      this.initialized = true;
    }

    // Smoothly estimate horizontal acceleration (px/s²) over the frame
    const rawAccelX = (vx - this.lastVx) / dt;
    const accelX = clamp(rawAccelX, -950, 950);
    this.lastVx = vx;

    // Rate of cable length change (px/s) for angular momentum conservation
    const rawCableRate = (cableLength - this.lastCableLength) / dt;
    const cableRate = clamp(rawCableRate, -260, 260);
    this.lastCableLength = cableLength;

    const hasCargo = weightTons > 0;
    const effectiveLength = Math.max(46, cableLength + (hasCargo ? 32 : 18));

    // Weight ratio: heavier loads resist starting/stopping slightly more (stronger momentum)
    const massRatio = hasCargo ? clamp(weightTons / 20, 0.72, 1.85) : 0.55;

    // Drive influence scales up slightly for sudden braking/acceleration
    const driveGain = isBraking ? 1.18 : 1.0;
    const inertialAccel = -accelX * facing * driveGain * (hasCargo ? 0.92 : 0.78);

    // Subtle coastal breeze keeps the idle hook subtly alive
    const breeze = Math.sin(this.elapsed * 1.15) * (hasCargo ? 0.012 : 0.02);

    // Damping: calm enough to swing on sudden moves, strong enough to settle cleanly when careful
    const linearDamping = hasCargo ? 1.35 / Math.pow(massRatio, 0.35) : 1.85;
    const quadraticDamping = 0.85;

    // Sub-step integration (semi-implicit Euler)
    let remaining = Math.min(dt, 0.05);
    while (remaining > 1e-6) {
      const h = Math.min(remaining, this.fixedSubStep);
      remaining -= h;

      // Gravity restoring torque + crane acceleration inertia + hoist conservation term
      const gravityTorque = -(this.gravity / effectiveLength) * Math.sin(this.angle);
      const inertiaTorque = (inertialAccel / effectiveLength) * Math.cos(this.angle);
      const coriolisTerm = (-2 * cableRate * this.angularVelocity) / effectiveLength;
      const dampingTerm = -(linearDamping + quadraticDamping * Math.abs(this.angularVelocity)) * this.angularVelocity;
      const breezeTerm = (breeze - this.angle) * 0.25;

      const angularAccel = gravityTorque + inertiaTorque + coriolisTerm + dampingTerm + breezeTerm + windTorque;

      this.angularVelocity += angularAccel * h;
      this.angularVelocity = clamp(this.angularVelocity, -this.maxAngularVelocity, this.maxAngularVelocity);
      this.angle += this.angularVelocity * h;

      // Enforce realistic maximum swing angle with soft bounce damping
      if (this.angle > this.maxAngle) {
        this.angle = this.maxAngle;
        if (this.angularVelocity > 0) this.angularVelocity *= -0.18;
      } else if (this.angle < -this.maxAngle) {
        this.angle = -this.maxAngle;
        if (this.angularVelocity < 0) this.angularVelocity *= -0.18;
      }

      // Secondary cargo body tilt lag beneath the hoist slings
      const tiltStiffness = hasCargo ? 22 / Math.pow(massRatio, 0.3) : 28;
      const tiltDamping = hasCargo ? 5.2 : 6.4;
      const tiltTarget = this.angle * (hasCargo ? 1.12 : 1.0);
      const tiltAccel = (tiltTarget - this.cargoTilt) * tiltStiffness - this.cargoTiltVelocity * tiltDamping;
      this.cargoTiltVelocity += tiltAccel * h;
      this.cargoTilt += this.cargoTiltVelocity * h;
      this.cargoTilt = clamp(this.cargoTilt, -this.maxAngle * 1.15, this.maxAngle * 1.15);
    }

    // Eliminate negligible micro-drift once virtually still
    if (
      Math.abs(accelX) < 5 &&
      Math.abs(this.angularVelocity) < 0.002 &&
      Math.abs(this.angle - breeze) < 0.002
    ) {
      this.angularVelocity = 0;
    }
  }
}

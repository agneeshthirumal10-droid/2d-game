import { Entity } from './entity.js';
import { clamp, degToRad } from '../utils/math.js';

/**
 * Reusable 2D industrial harbour crane vehicle entity (HARBOUR CRANE G0775).
 * Positioned by ground-contact center (x, y) where y is the bottom of the tires.
 *
 * Features:
 * - Heavy-duty mobile crane chassis with outriggers, bumper, mudguards & lights
 * - Detailed turret / counterweight housing with engine louvers, exhaust & stencils
 * - Forward operator cabin with sloped safety glass, mullions & warm interior glow
 * - Articulated telescopic boom with hydraulic cylinders, hoist drum & pulley head
 * - Suspended hoist cables and hazard-striped hook block with subtle pendulum sway
 * - 4 rotating heavy-duty industrial tires with visible lug bolts & tread notches
 * - Grounded vehicle shadow and subtle ambient overhang shading
 */
export class CraneVehicle extends Entity {
  /**
   * @param {object} [options]
   * @param {string} [options.id]
   * @param {number} [options.x] - Horizontal center on the dock apron.
   * @param {number} [options.y] - Ground contact Y (bottom edge of tires).
   * @param {number} [options.scale] - Uniform visual scale factor.
   * @param {1|-1} [options.facing] - 1 faces right, -1 faces left.
   * @param {number} [options.boomAngleDeg] - Elevation angle above horizontal (degrees).
   * @param {number} [options.boomLength] - Boom length in logical pixels.
   * @param {number} [options.cableLength] - Hoist cable drop length from boom head.
   */
  constructor({
    id = 'crane-g0775',
    x = 580,
    y = 664,
    scale = 1,
    facing = 1,
    boomAngleDeg = 31,
    boomLength = 250,
    cableLength = 104,
  } = {}) {
    super({ id, x, y, width: 256, height: 145 });

    this.initialState = {
      x,
      y,
      boomAngleDeg: clamp(boomAngleDeg, 12, 65),
      boomLength,
      cableLength,
    };

    this.scale = scale;
    this.facing = facing >= 0 ? 1 : -1;

    // Movement & wheel rotation physics
    this.maxSpeed = 190;
    this.precisionMaxSpeed = 68;
    this.acceleration = 380;
    this.precisionAcceleration = 210;
    this.deceleration = 270;
    this.brakingForce = 680;
    this.wheelRadius = 21;
    this.wheelPositions = [-94, -38, 38, 94];
    this.wheelRotation = 0;

    // Drive status flags for HUD & brake-light feedback
    this.isBraking = false;
    this.isPrecision = false;

    // Horizontal travel bounds inside the open harbour apron
    this.minX = 285;
    this.maxX = 885;

    // Boom & hoist kinematics
    this.boomAngleDeg = this.initialState.boomAngleDeg;
    this.boomLength = boomLength;
    this.minCableLength = 28;
    this.maxCableLength = 220;
    this.cableLength = clamp(cableLength, this.minCableLength, this.getEffectiveMaxCableLength());
    this.cableVelocity = 0;
    this.maxCableSpeed = 145;
    this.precisionCableSpeed = 52;
    this.cableAcceleration = 460;
    this.cableDeceleration = 520;
    this.sheaveRotation = 0;
    this.isHoisting = false;
    this.hoistDirection = 0; // -1 raising, +1 lowering, 0 idle
    this.attachedCargoHeight = 0;

    // Secondary animation state
    this.elapsed = 0;
    this.hookSwingAngle = 0;
    this.hookSwingVelocity = 0;
    this.exhaustPuffs = [];
    this.exhaustTimer = 0;
    this.lastVx = 0;
  }

  /**
   * Compute boom head position in local crane coordinates (relative to this.x, this.y).
   */
  _getBoomHeadLocal() {
    const pivotX = -22;
    const pivotY = -112;
    const angle = -degToRad(this.boomAngleDeg);
    return {
      x: pivotX + Math.cos(angle) * this.boomLength,
      y: pivotY + Math.sin(angle) * this.boomLength,
      angle,
      pivotX,
      pivotY,
    };
  }

  /**
   * Maximum cable length that keeps the bottom tip of the metal lifting hook
   * safely above the concrete dock apron surface (local y = -8).
   */
  getEffectiveMaxCableLength() {
    const head = this._getBoomHeadLocal();
    const hookBottomOffset = 42 + this.attachedCargoHeight;
    const groundClearance = 8;
    const maxByGround = (-head.y - hookBottomOffset - groundClearance) / Math.max(0.85, Math.cos(this.hookSwingAngle));
    return Math.max(this.minCableLength, Math.min(this.maxCableLength, maxByGround));
  }

  /**
   * Return the world-space coordinates of the boom head pulley sheave.
   */
  getBoomHeadWorldPosition() {
    const head = this._getBoomHeadLocal();
    return {
      x: this.x + head.x * this.scale * this.facing,
      y: this.y + head.y * this.scale,
    };
  }

  /**
   * Return the world-space coordinates of the forged lifting hook saddle.
   * Useful for cargo attachment in subsequent gameplay phases.
   */
  getHookWorldPosition() {
    const head = this._getBoomHeadLocal();
    const hookDist = this.cableLength + 30;
    const localX = head.x + Math.sin(-this.hookSwingAngle) * hookDist;
    const localY = head.y + 4 + Math.cos(this.hookSwingAngle) * hookDist;
    return {
      x: this.x + localX * this.scale * this.facing,
      y: this.y + localY * this.scale,
    };
  }

  /**
   * Reset the crane back to its starting position and clear all motion state.
   */
  reset() {
    this.x = this.initialState.x;
    this.y = this.initialState.y;
    this.vx = 0;
    this.vy = 0;
    this.lastVx = 0;
    this.wheelRotation = 0;
    this.hookSwingAngle = 0;
    this.hookSwingVelocity = 0;
    this.cableVelocity = 0;
    this.sheaveRotation = 0;
    this.isBraking = false;
    this.isPrecision = false;
    this.isHoisting = false;
    this.hoistDirection = 0;
    this.attachedCargoHeight = 0;
    this.exhaustPuffs = [];
    this.exhaustTimer = 0;
    this.boomAngleDeg = this.initialState.boomAngleDeg;
    this.boomLength = this.initialState.boomLength;
    this.cableLength = clamp(this.initialState.cableLength, this.minCableLength, this.getEffectiveMaxCableLength());
  }

  /**
   * Smoothly raise (-1) or lower (+1) the crane lifting hook and cable.
   * @param {number} hoistDir - -1 (raise / W / Up), 0 (stop), +1 (lower / S / Down).
   * @param {number} dt - Clamped delta time in seconds.
   * @param {{ precision?: boolean }} [options]
   */
  applyHoistInput(hoistDir, dt, { precision = false } = {}) {
    const dir = clamp(hoistDir, -1, 1);
    const maxSpeed = precision ? this.precisionCableSpeed : this.maxCableSpeed;

    if (dir !== 0) {
      this.hoistDirection = dir;
      this.isHoisting = true;

      if (this.cableVelocity !== 0 && Math.sign(this.cableVelocity) !== Math.sign(dir)) {
        // Responsive braking when reversing hoist direction
        const reverseBrake = this.cableDeceleration * 1.4 * dt;
        if (Math.abs(this.cableVelocity) <= reverseBrake) {
          this.cableVelocity = 0;
        } else {
          this.cableVelocity -= Math.sign(this.cableVelocity) * reverseBrake;
        }
      } else if (Math.abs(this.cableVelocity) > maxSpeed) {
        const trim = this.cableDeceleration * dt;
        this.cableVelocity = Math.sign(this.cableVelocity) * Math.max(maxSpeed, Math.abs(this.cableVelocity) - trim);
      } else {
        this.cableVelocity += dir * this.cableAcceleration * dt;
        if (Math.abs(this.cableVelocity) > maxSpeed) {
          this.cableVelocity = Math.sign(this.cableVelocity) * maxSpeed;
        }
      }
    } else {
      this.hoistDirection = 0;
      if (Math.abs(this.cableVelocity) > 0.5) {
        const decel = this.cableDeceleration * dt;
        if (Math.abs(this.cableVelocity) <= decel) {
          this.cableVelocity = 0;
        } else {
          this.cableVelocity -= Math.sign(this.cableVelocity) * decel;
        }
        this.isHoisting = Math.abs(this.cableVelocity) > 1;
      } else {
        this.cableVelocity = 0;
        this.isHoisting = false;
      }
    }
  }

  /**
   * Drive the crane horizontally by applying input intent (-1, 0, 1).
   * Handles acceleration, smooth deceleration, active opposite-direction braking,
   * precision speed limiting (SHIFT), and clean stopping without jitter.
   * @param {number} inputDir - -1 (left), 0 (coast/stop), 1 (right).
   * @param {number} dt - Clamped delta time in seconds.
   * @param {{ precision?: boolean }} [options]
   */
  applyDriveInput(inputDir, dt, { precision = false } = {}) {
    const dir = clamp(inputDir, -1, 1);
    this.isPrecision = precision;
    this.isBraking = false;

    const targetMaxSpeed = precision ? this.precisionMaxSpeed : this.maxSpeed;
    const accelRate = precision ? this.precisionAcceleration : this.acceleration;

    if (dir !== 0) {
      const movingOpposite = this.vx !== 0 && Math.sign(this.vx) !== Math.sign(dir);

      if (movingOpposite) {
        // Active braking when commanding opposite direction
        this.isBraking = true;
        const brakeDelta = this.brakingForce * dt;
        if (Math.abs(this.vx) <= brakeDelta) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * brakeDelta;
        }
      } else if (Math.abs(this.vx) > targetMaxSpeed) {
        // Smoothly slow down if entering precision mode while moving faster
        this.isBraking = true;
        const trimDelta = this.brakingForce * 0.65 * dt;
        this.vx = Math.sign(this.vx) * Math.max(targetMaxSpeed, Math.abs(this.vx) - trimDelta);
      } else {
        // Accelerate smoothly up to the active max speed
        this.vx += dir * accelRate * dt;
        if (Math.abs(this.vx) > targetMaxSpeed) {
          this.vx = Math.sign(this.vx) * targetMaxSpeed;
        }
      }
    } else if (Math.abs(this.vx) > 0.5) {
      // Smooth rolling deceleration to a clean stop
      const decel = this.deceleration * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    } else {
      this.vx = 0;
    }
  }

  /**
   * Update crane movement, wheel rotation, cable sway, and exhaust particles.
   * @param {number} dt - Clamped delta time in seconds.
   */
  update(dt) {
    this.elapsed += dt;

    // Integrate horizontal motion & clamp safely to the dockside apron
    const prevX = this.x;
    this.x = clamp(this.x + this.vx * dt, this.minX, this.maxX);
    const actualDx = this.x - prevX;

    if ((this.x === this.minX && this.vx < 0) || (this.x === this.maxX && this.vx > 0)) {
      this.vx = 0;
    }

    // Physically consistent wheel rotation: theta += dx / radius (adjusted for facing flip)
    const visualDx = actualDx * this.facing;
    this.wheelRotation += visualDx / (this.wheelRadius * this.scale);

    // Integrate cable extension/retraction strictly within safe boundaries
    const prevCableLength = this.cableLength;
    const effectiveMaxCable = this.getEffectiveMaxCableLength();
    this.cableLength = clamp(
      this.cableLength + this.cableVelocity * dt,
      this.minCableLength,
      effectiveMaxCable
    );
    const actualCableDelta = this.cableLength - prevCableLength;

    if (
      (this.cableLength <= this.minCableLength && this.cableVelocity < 0) ||
      (this.cableLength >= effectiveMaxCable && this.cableVelocity > 0)
    ) {
      this.cableVelocity = 0;
      this.isHoisting = false;
    }

    // Rotate boom head pulley sheave proportionally to cable travel
    this.sheaveRotation += actualCableDelta / 6.5;

    // Subtle pendulum sway on the suspended hook block (length-weighted frequency)
    const accelX = dt > 0 ? (this.vx - this.lastVx) / dt : 0;
    this.lastVx = this.vx;

    const lengthFactor = clamp(110 / Math.max(40, this.cableLength), 0.55, 1.85);
    const springK = 14.0 * lengthFactor;
    const damping = 3.2;
    const swayDrive = clamp(-accelX * 0.00055 * this.facing, -0.35, 0.35);
    const idleBreeze = Math.sin(this.elapsed * 1.4) * 0.018;
    const torque = (idleBreeze - this.hookSwingAngle) * springK + swayDrive;

    this.hookSwingVelocity += torque * dt;
    this.hookSwingVelocity *= Math.max(0, 1 - damping * dt);
    this.hookSwingAngle = clamp(this.hookSwingAngle + this.hookSwingVelocity * dt, -0.26, 0.26);

    // Gentle exhaust puffs from diesel stack
    this.exhaustTimer += dt;
    const spawnInterval = Math.abs(this.vx) > 8 ? 0.22 : 0.55;
    if (this.exhaustTimer >= spawnInterval) {
      this.exhaustTimer = 0;
      this.exhaustPuffs.push({
        x: -102,
        y: -124,
        r: 3.5,
        alpha: Math.abs(this.vx) > 8 ? 0.26 : 0.16,
        vx: -12 - Math.abs(this.vx) * 0.08 * this.facing,
        vy: -24 - Math.random() * 8,
      });
    }

    for (let i = this.exhaustPuffs.length - 1; i >= 0; i--) {
      const p = this.exhaustPuffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 9 * dt;
      p.alpha -= 0.22 * dt;
      if (p.alpha <= 0.01) {
        this.exhaustPuffs.splice(i, 1);
      }
    }
  }

  /**
   * Render the complete industrial harbour crane vehicle.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale * this.facing, this.scale);

    // 1. Grounded contact & boom ambient shadow
    this._drawGroundShadows(ctx);

    // 2. Subtle diesel exhaust puffs behind the turret stack
    this._drawExhaustPuffs(ctx);

    // 3. Forward headlight light cone across the concrete apron
    this._drawHeadlightBeam(ctx);

    // 4. Lower vehicle chassis, outriggers, bumpers, mudguards & lights
    this._drawChassis(ctx);

    // 5. Telescopic boom, hydraulic cylinders, hoist cable & hook block
    this._drawBoomAndHoist(ctx);

    // 6. Turret body, counterweight, engine housing & industrial stencils
    this._drawCraneBody(ctx);

    // 7. Forward operator cabin with sloped windows & warm interior glow
    this._drawCabin(ctx);

    // 8. Rotating heavy-duty industrial wheels (foreground layer)
    this._drawWheels(ctx);

    ctx.restore();
  }

  _drawGroundShadows(ctx) {
    ctx.save();
    // Main soft cast shadow directly beneath the chassis and tires
    const mainShadow = ctx.createRadialGradient(0, 2, 18, 0, 2, 148);
    mainShadow.addColorStop(0, 'rgba(5, 10, 16, 0.62)');
    mainShadow.addColorStop(0.75, 'rgba(5, 10, 16, 0.36)');
    mainShadow.addColorStop(1, 'rgba(5, 10, 16, 0)');
    ctx.fillStyle = mainShadow;
    ctx.beginPath();
    ctx.ellipse(6, 4, 152, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp tight contact shadow strips under each wheel
    ctx.fillStyle = 'rgba(4, 8, 12, 0.68)';
    for (const wx of this.wheelPositions) {
      ctx.beginPath();
      ctx.ellipse(wx, 1, 22, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawExhaustPuffs(ctx) {
    ctx.save();
    for (const p of this.exhaustPuffs) {
      const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
      grad.addColorStop(0, `rgba(195, 206, 218, ${p.alpha})`);
      grad.addColorStop(1, 'rgba(195, 206, 218, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawHeadlightBeam(ctx) {
    ctx.save();
    const beam = ctx.createLinearGradient(126, -34, 250, -6);
    beam.addColorStop(0, 'rgba(255, 232, 168, 0.28)');
    beam.addColorStop(0.55, 'rgba(255, 224, 148, 0.08)');
    beam.addColorStop(1, 'rgba(255, 224, 148, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(126, -39);
    ctx.lineTo(256, -24);
    ctx.lineTo(256, 8);
    ctx.lineTo(126, -28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawChassis(ctx) {
    ctx.save();

    // Recessed dark axle beam behind wheels
    ctx.fillStyle = '#18212a';
    ctx.fillRect(-114, -30, 228, 13);

    // Main heavy steel carrier frame
    ctx.fillStyle = '#2d3a46';
    ctx.fillRect(-126, -54, 252, 26);

    // Upper bevel highlight along deck edge
    ctx.fillStyle = '#4f6274';
    ctx.fillRect(-126, -54, 252, 3);

    // Amber safety trim along chassis side skirt
    ctx.fillStyle = '#e8a328';
    ctx.fillRect(-124, -46, 248, 5);

    // Industrial hazard bumper stripes (rear left & front right)
    this._drawHazardBlock(ctx, -130, -48, 14, 22);
    this._drawHazardBlock(ctx, 116, -48, 14, 22);

    // Central hydraulic outrigger stabilizer housings
    ctx.fillStyle = '#202a34';
    ctx.fillRect(-14, -48, 28, 34);
    ctx.fillStyle = '#e8a328';
    ctx.fillRect(-16, -18, 32, 6); // Stowed steel outrigger pad
    ctx.fillStyle = '#182028';
    ctx.fillRect(-10, -42, 20, 4);

    // Subtle wheel arch fenders above each tire pair
    ctx.strokeStyle = '#1b242d';
    ctx.lineWidth = 4;
    for (const wx of this.wheelPositions) {
      ctx.beginPath();
      ctx.arc(wx, -21, 24.5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }

    // Small deck toolboxes / air tanks
    ctx.fillStyle = '#1e2832';
    ctx.fillRect(-68, -42, 16, 12);
    ctx.fillRect(52, -42, 16, 12);
    ctx.fillStyle = '#53677a';
    ctx.fillRect(-67, -41, 14, 2);
    ctx.fillRect(53, -41, 14, 2);

    // Rear taillight (brightens with glow during active braking)
    if (this.isBraking) {
      const brakeGlow = ctx.createRadialGradient(-130, -36, 1, -130, -36, 16);
      brakeGlow.addColorStop(0, 'rgba(255, 90, 72, 0.92)');
      brakeGlow.addColorStop(1, 'rgba(255, 90, 72, 0)');
      ctx.fillStyle = brakeGlow;
      ctx.beginPath();
      ctx.arc(-130, -36, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = this.isBraking ? '#ff6959' : '#d9483b';
    ctx.fillRect(-131, -40, 4, 8);
    // Front headlight (warm bright glow)
    ctx.fillStyle = '#fff0c2';
    ctx.fillRect(127, -40, 4, 8);

    // Turret slewing ring collar sitting on top of the chassis deck
    ctx.fillStyle = '#1b232b';
    ctx.fillRect(-62, -62, 100, 9);
    ctx.fillStyle = '#6d8296';
    ctx.fillRect(-58, -59, 92, 2);

    ctx.restore();
  }

  _drawCraneBody(ctx) {
    ctx.save();

    // Rear dark cast-iron counterweight block
    ctx.fillStyle = '#242e38';
    ctx.beginPath();
    ctx.moveTo(-124, -62);
    ctx.lineTo(-84, -62);
    ctx.lineTo(-84, -108);
    ctx.lineTo(-114, -108);
    ctx.lineTo(-126, -94);
    ctx.closePath();
    ctx.fill();

    // Counterweight hazard chevrons
    ctx.fillStyle = '#f5b041';
    for (let cy = -98; cy <= -70; cy += 12) {
      ctx.fillRect(-121, cy, 12, 5);
    }

    // Exhaust stack behind engine housing
    ctx.fillStyle = '#1e2730';
    ctx.fillRect(-106, -124, 6, 18);
    ctx.fillStyle = '#4e6274';
    ctx.fillRect(-108, -126, 10, 3);

    // Main yellow/amber industrial turret & engine housing
    ctx.fillStyle = '#df9a26';
    ctx.beginPath();
    ctx.moveTo(-88, -62);
    ctx.lineTo(18, -62);
    ctx.lineTo(18, -96);
    ctx.lineTo(-4, -110);
    ctx.lineTo(-88, -110);
    ctx.closePath();
    ctx.fill();

    // Upper bevel highlight on engine hood
    ctx.fillStyle = '#f8c35c';
    ctx.beginPath();
    ctx.moveTo(-88, -110);
    ctx.lineTo(-4, -110);
    ctx.lineTo(16, -97);
    ctx.lineTo(16, -92);
    ctx.lineTo(-88, -104);
    ctx.closePath();
    ctx.fill();

    // Dark recessed panel & engine ventilation louvers
    ctx.fillStyle = '#283440';
    ctx.fillRect(-80, -96, 48, 22);
    ctx.fillStyle = '#18212a';
    for (let ly = -92; ly <= -78; ly += 4.5) {
      ctx.fillRect(-76, ly, 40, 2);
    }

    // Boom pivot mount bracket (A-frame ear)
    ctx.fillStyle = '#2b3844';
    ctx.beginPath();
    ctx.moveTo(-34, -106);
    ctx.lineTo(-10, -106);
    ctx.lineTo(-16, -122);
    ctx.lineTo(-28, -122);
    ctx.closePath();
    ctx.fill();

    // Steel pivot pin bolt
    ctx.fillStyle = '#a7b8c9';
    ctx.beginPath();
    ctx.arc(-22, -112, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b242c';
    ctx.beginPath();
    ctx.arc(-22, -112, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Safety handrail along top edge of turret
    ctx.strokeStyle = '#d2dee9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-86, -110);
    ctx.lineTo(-86, -121);
    ctx.lineTo(-34, -121);
    ctx.lineTo(-34, -110);
    ctx.moveTo(-60, -121);
    ctx.lineTo(-60, -110);
    ctx.stroke();

    // Side stencil branding: G0775 & SWL 45T
    ctx.fillStyle = '#172029';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('G0775', -22, -74);
    ctx.font = '700 7.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SWL 45T', -22, -66);

    // Access ladder steps near cab
    ctx.strokeStyle = '#25313c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, -64);
    ctx.lineTo(10, -34);
    ctx.moveTo(18, -64);
    ctx.lineTo(18, -34);
    for (let sy = -58; sy <= -38; sy += 6) {
      ctx.moveTo(10, sy);
      ctx.lineTo(18, sy);
    }
    ctx.stroke();

    ctx.restore();
  }

  _drawCabin(ctx) {
    ctx.save();
    const x = 22;
    const baseY = -54;

    // Cab main shell
    ctx.fillStyle = '#e8a328';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x + 68, baseY);
    ctx.lineTo(x + 74, baseY - 34);
    ctx.lineTo(x + 56, baseY - 62);
    ctx.lineTo(x + 4, baseY - 62);
    ctx.lineTo(x, baseY - 56);
    ctx.closePath();
    ctx.fill();

    // Lower dark metal kick panel
    ctx.fillStyle = '#27333e';
    ctx.fillRect(x, baseY - 14, 68, 14);

    // Roof cap overhang
    ctx.fillStyle = '#202b36';
    ctx.fillRect(x - 2, baseY - 66, 62, 5);

    // Window dark frame + warm dusk interior glow
    ctx.fillStyle = '#182430';
    ctx.beginPath();
    ctx.moveTo(x + 8, baseY - 22);
    ctx.lineTo(x + 64, baseY - 22);
    ctx.lineTo(x + 67, baseY - 34);
    ctx.lineTo(x + 52, baseY - 56);
    ctx.lineTo(x + 8, baseY - 56);
    ctx.closePath();
    ctx.fill();

    // Warm interior instrument illumination
    const cabGlow = ctx.createLinearGradient(x + 12, baseY - 56, x + 56, baseY - 22);
    cabGlow.addColorStop(0, 'rgba(255, 224, 152, 0.72)');
    cabGlow.addColorStop(1, 'rgba(130, 178, 210, 0.42)');
    ctx.fillStyle = cabGlow;
    ctx.beginPath();
    ctx.moveTo(x + 11, baseY - 25);
    ctx.lineTo(x + 61, baseY - 25);
    ctx.lineTo(x + 63.5, baseY - 34);
    ctx.lineTo(x + 50, baseY - 53);
    ctx.lineTo(x + 11, baseY - 53);
    ctx.closePath();
    ctx.fill();

    // Subtle operator silhouette seated inside
    ctx.fillStyle = 'rgba(24, 34, 44, 0.65)';
    ctx.beginPath();
    ctx.arc(x + 34, baseY - 40, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 28, baseY - 35, 11, 10);

    // Diagonal glass specular reflection streak
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x + 40, baseY - 53);
    ctx.lineTo(x + 48, baseY - 53);
    ctx.lineTo(x + 34, baseY - 25);
    ctx.lineTo(x + 26, baseY - 25);
    ctx.closePath();
    ctx.fill();

    // Vertical cab window mullion divider
    ctx.strokeStyle = '#202b36';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 42, baseY - 55);
    ctx.lineTo(x + 46, baseY - 22);
    ctx.stroke();

    // Door handle
    ctx.fillStyle = '#1b242c';
    ctx.fillRect(x + 14, baseY - 19, 8, 2.5);

    // Side wing mirror
    ctx.strokeStyle = '#202b36';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 64, baseY - 42);
    ctx.lineTo(x + 74, baseY - 42);
    ctx.stroke();
    ctx.fillStyle = '#324252';
    ctx.fillRect(x + 72, baseY - 48, 4, 12);

    // Blinking rooftop amber strobe beacon
    const beaconPulse = 0.55 + 0.45 * Math.sin(this.elapsed * 8.5);
    const bx = x + 32;
    const by = baseY - 70;
    const bGlow = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
    bGlow.addColorStop(0, `rgba(255, 196, 66, ${0.85 * beaconPulse})`);
    bGlow.addColorStop(1, 'rgba(255, 196, 66, 0)');
    ctx.fillStyle = bGlow;
    ctx.beginPath();
    ctx.arc(bx, by, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = beaconPulse > 0.5 ? '#ffd45e' : '#a86e18';
    ctx.fillRect(bx - 3.5, by - 3, 7, 6);

    ctx.restore();
  }

  _drawBoomAndHoist(ctx) {
    ctx.save();
    const pivotX = -22;
    const pivotY = -112;
    const angle = -degToRad(this.boomAngleDeg);
    const headX = pivotX + Math.cos(angle) * this.boomLength;
    const headY = pivotY + Math.sin(angle) * this.boomLength;

    // Twin hydraulic lift cylinder connecting turret base to underside of boom
    const cylBaseX = 16;
    const cylBaseY = -88;
    const cylTipX = pivotX + Math.cos(angle) * 96 + Math.sin(angle) * 9;
    const cylTipY = pivotY + Math.sin(angle) * 96 - Math.cos(angle) * 9;

    // Outer yellow cylinder barrel
    ctx.strokeStyle = '#c8871c';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cylBaseX, cylBaseY);
    ctx.lineTo((cylBaseX + cylTipX) * 0.52, (cylBaseY + cylTipY) * 0.52);
    ctx.stroke();

    // Inner chrome piston rod
    ctx.strokeStyle = '#c6d6e6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo((cylBaseX + cylTipX) * 0.48, (cylBaseY + cylTipY) * 0.48);
    ctx.lineTo(cylTipX, cylTipY);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Boom main telescopic structure (rotated around pivot)
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);

    // Outer boom section (amber steel box girder)
    ctx.fillStyle = '#df9a26';
    ctx.beginPath();
    ctx.moveTo(-6, -13);
    ctx.lineTo(148, -10);
    ctx.lineTo(148, 10);
    ctx.lineTo(-6, 13);
    ctx.closePath();
    ctx.fill();

    // Top highlight strip on outer boom
    ctx.fillStyle = '#f8c35c';
    ctx.fillRect(-6, -12, 154, 3);

    // Subtle dark structural side panel + lattice truss accents
    ctx.strokeStyle = 'rgba(28, 38, 48, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let tx = 14; tx < 138; tx += 22) {
      ctx.moveTo(tx, -8);
      ctx.lineTo(tx + 12, 8);
      ctx.lineTo(tx + 22, -8);
    }
    ctx.stroke();

    // Boom collar flange
    ctx.fillStyle = '#25313c';
    ctx.fillRect(142, -12, 10, 24);

    // Inner telescoping steel extension arm
    ctx.fillStyle = '#384756';
    ctx.fillRect(152, -7.5, this.boomLength - 152, 15);
    ctx.fillStyle = '#6d8296';
    ctx.fillRect(152, -7.5, this.boomLength - 152, 2.5);

    // Subtle warning stripe near boom tip
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(this.boomLength - 32, -7.5, 16, 15);
    ctx.fillStyle = '#1b242c';
    ctx.fillRect(this.boomLength - 26, -7.5, 5, 15);

    // Top wire hoist cable running along boom spine
    ctx.strokeStyle = '#9cb0c2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, -14);
    ctx.lineTo(this.boomLength + 4, -10);
    ctx.stroke();

    // Pulley head sheave housing (rotates visibly as cable extends/retracts)
    ctx.fillStyle = '#202b36';
    ctx.beginPath();
    ctx.arc(this.boomLength, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(this.boomLength, 0);
    ctx.rotate(this.sheaveRotation);
    ctx.fillStyle = '#7e93a6';
    ctx.beginPath();
    ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2933';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#1a232b';
    ctx.beginPath();
    ctx.arc(this.boomLength, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Boom tip work floodlight glow
    const tipGlow = ctx.createRadialGradient(this.boomLength + 4, 8, 1, this.boomLength + 4, 8, 16);
    tipGlow.addColorStop(0, 'rgba(255, 240, 198, 0.72)');
    tipGlow.addColorStop(1, 'rgba(255, 240, 198, 0)');
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(this.boomLength + 4, 8, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Suspended hoist cables & detailed metal lifting hook (with gentle pendulum sway)
    ctx.save();
    ctx.translate(headX, headY + 4);
    ctx.rotate(this.hookSwingAngle);

    // Twin high-visibility steel hoist cables with subtle metallic highlight
    ctx.strokeStyle = '#c4d5e3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-4, this.cableLength);
    ctx.moveTo(4, 0);
    ctx.lineTo(4, this.cableLength);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-4.6, 0);
    ctx.lineTo(-4.6, this.cableLength);
    ctx.moveTo(3.4, 0);
    ctx.lineTo(3.4, this.cableLength);
    ctx.stroke();

    // Heavy yellow/black sheave hook block
    const blockY = this.cableLength;
    ctx.fillStyle = '#e8a328';
    ctx.fillRect(-11, blockY, 22, 20);
    ctx.fillStyle = '#1a222a';
    ctx.fillRect(-11, blockY + 4, 22, 4);
    ctx.fillRect(-11, blockY + 12, 22, 4);
    ctx.strokeStyle = '#1a222a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11, blockY, 22, 20);

    // Center pulley pin rivet on hook block
    ctx.fillStyle = '#9bb0c4';
    ctx.beginPath();
    ctx.arc(0, blockY + 10, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Swivel clevis collar
    ctx.fillStyle = '#384756';
    ctx.fillRect(-4, blockY + 20, 8, 5);

    // Forged steel lifting hook with bevel highlight & safety latch
    ctx.strokeStyle = '#8096aa';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, blockY + 24);
    ctx.lineTo(0, blockY + 27);
    ctx.arc(0, blockY + 33, 6.5, -Math.PI / 2, Math.PI * 1.12, false);
    ctx.stroke();

    // Metallic bevel sheen along outer curve of hook
    ctx.strokeStyle = '#c8d8e6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, blockY + 33, 7.2, -Math.PI * 0.25, Math.PI * 0.85, false);
    ctx.stroke();

    // Spring-loaded safety latch across hook throat
    ctx.strokeStyle = '#f5b041';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, blockY + 26.5);
    ctx.lineTo(-5.5, blockY + 31.5);
    ctx.stroke();
    ctx.lineCap = 'butt';

    ctx.restore();
    ctx.restore();
  }

  _drawWheels(ctx) {
    const r = this.wheelRadius;
    for (const wx of this.wheelPositions) {
      ctx.save();
      ctx.translate(wx, -r);
      ctx.rotate(this.wheelRotation);

      // Outer heavy rubber tire
      ctx.fillStyle = '#151c22';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Deep tread lugs around circumference (clearly shows rotation)
      ctx.fillStyle = '#26313b';
      const lugs = 12;
      for (let i = 0; i < lugs; i++) {
        const a = (i / lugs) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-2.5, -r - 0.5, 5, 4);
        ctx.restore();
      }

      // Tire sidewall ring
      ctx.strokeStyle = '#2d3945';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
      ctx.stroke();

      // Industrial steel wheel rim
      ctx.fillStyle = '#53677a';
      ctx.beginPath();
      ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
      ctx.fill();

      // High-contrast spoke bar so wheel spin reads cleanly at any speed
      ctx.fillStyle = '#df9a26';
      ctx.fillRect(-2.5, -(r - 10), 5, (r - 10) * 2);
      ctx.fillRect(-(r - 10), -2.5, (r - 10) * 2, 5);

      // Center axle hub cap
      ctx.fillStyle = '#1f2933';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9bb0c4';
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  _drawHazardBlock(ctx, x, y, w, h) {
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#182028';
    for (let sy = y + 2; sy < y + h; sy += 8) {
      ctx.fillRect(x, sy, w, 4);
    }
  }
}

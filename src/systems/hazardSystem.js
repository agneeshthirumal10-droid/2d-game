import { Forklift } from '../entities/forklift.js';
import { rectIntersects } from './collisionSystem.js';

/**
 * Centralized Hazard & Environmental Effects System for Level 2.
 *
 * Manages:
 * - Moving forklifts with distinct patrol patterns
 * - Visible animated wind streak particles synced to WindSystem
 * - Restricted dock zone visual hazard strips & entry detection
 * - Fair collision cooldowns, damage/penalty calculation, warning pulse animation
 * - Physical swing impulse on cargo when clipped by a moving hazard
 */
export class HazardSystem {
  constructor() {
    this.active = false;
    this.elapsed = 0;
    this.forklifts = [];
    this.hitCooldown = 0;
    this.warningFlashTimer = 0;
    this.lastHazardMessage = '';

    // Restricted dock floor zone near the east container yard
    this.restrictedDockZone = {
      id: 'dock-hazard-zone',
      label: 'RESTRICTED HAZARD ZONE',
      left: 966,
      top: 486,
      right: 1246,
      bottom: 586,
    };

    // Moving overhead hazard sign/beam patrolling the upper apron
    this.overheadBarrier = {
      x: 700,
      y: 356,
      width: 68,
      height: 16,
      minX: 540,
      maxX: 900,
      speed: 54,
      dir: 1,
    };

    // Animated wind streaks
    this.windStreaks = [];
    for (let i = 0; i < 18; i++) {
      this.windStreaks.push({
        x: Math.random() * 1280,
        y: 80 + Math.random() * 440,
        len: 28 + Math.random() * 42,
        alpha: 0.12 + Math.random() * 0.16,
      });
    }
  }

  reset(active = false) {
    this.active = active;
    this.elapsed = 0;
    this.hitCooldown = 0;
    this.warningFlashTimer = 0;
    this.lastHazardMessage = '';

    if (active) {
      this.forklifts = [
        new Forklift({ id: 'fl-1', x: 560, y: 586, minX: 480, maxX: 730, speed: 66, facing: 1 }),
        new Forklift({ id: 'fl-2', x: 860, y: 586, minX: 740, maxX: 956, speed: 80, facing: -1 }),
      ];
      this.overheadBarrier.x = 700;
      this.overheadBarrier.dir = 1;
    } else {
      this.forklifts = [];
    }
  }

  getOverheadBounds() {
    const b = this.overheadBarrier;
    return {
      left: b.x - b.width / 2,
      right: b.x + b.width / 2,
      top: b.y - b.height / 2,
      bottom: b.y + b.height / 2,
    };
  }

  /**
   * Advance all Level 2 hazards, wind streaks, and fair collision checks.
   *
   * @param {number} dt
   * @param {import('./windSystem.js').WindSystem} wind
   * @param {import('../entities/craneVehicle.js').CraneVehicle} crane
   * @param {import('./cargoManager.js').CargoManager} cargoManager
   * @returns {{ penalty: number, livesLost: number, warning: string | null }}
   */
  update(dt, wind, crane, cargoManager) {
    if (!this.active) {
      return { penalty: 0, livesLost: 0, warning: null };
    }

    this.elapsed += dt;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    if (this.warningFlashTimer > 0) this.warningFlashTimer = Math.max(0, this.warningFlashTimer - dt);

    // 1. Update wind streak particles
    const windVx = wind.speedKnots * 14;
    for (const s of this.windStreaks) {
      s.x += windVx * dt;
      if (s.x > 1340) s.x = -60;
      else if (s.x < -60) s.x = 1340;
    }

    // 2. Update forklifts
    for (const fl of this.forklifts) {
      fl.update(dt);
    }

    // 3. Update moving overhead industrial obstacle
    const b = this.overheadBarrier;
    b.x += b.speed * b.dir * dt;
    if (b.x >= b.maxX) {
      b.x = b.maxX;
      b.dir = -1;
    } else if (b.x <= b.minX) {
      b.x = b.minX;
      b.dir = 1;
    }

    // 4. Hazard collision detection (with fair cooldown)
    const cargo = cargoManager.attachedCargo;
    if (!cargo || this.hitCooldown > 0) {
      return { penalty: 0, livesLost: 0, warning: null };
    }

    const cargoBounds = cargo.getBounds();

    // Check moving forklifts
    for (const fl of this.forklifts) {
      if (rectIntersects(cargoBounds, fl.getBounds())) {
        this.hitCooldown = 2.0;
        this.warningFlashTimer = 0.85;
        this.lastHazardMessage = 'HAZARD HIT: FORKLIFT! -1 LIFE  •  -50 PTS';
        // Apply fair physical swing impulse away from forklift
        crane.physics.angularVelocity += (fl.facing > 0 ? 0.9 : -0.9);
        return { penalty: 50, livesLost: 1, warning: this.lastHazardMessage };
      }
    }

    // Check moving overhead obstacle
    if (rectIntersects(cargoBounds, this.getOverheadBounds())) {
      this.hitCooldown = 1.8;
      this.warningFlashTimer = 0.7;
      this.lastHazardMessage = 'OBSTACLE HIT: MOVING GANTRY BEAM! -30 PTS';
      crane.physics.angularVelocity += b.dir * 0.65;
      return { penalty: 30, livesLost: 0, warning: this.lastHazardMessage };
    }

    // Check restricted dock zone
    if (rectIntersects(cargoBounds, this.restrictedDockZone)) {
      this.hitCooldown = 2.2;
      this.warningFlashTimer = 0.6;
      this.lastHazardMessage = 'WARNING: RESTRICTED DOCK ZONE! -25 PTS';
      return { penalty: 25, livesLost: 0, warning: this.lastHazardMessage };
    }

    return { penalty: 0, livesLost: 0, warning: null };
  }

  /**
   * Render animated wind streaks, restricted dock zone stripes,
   * moving overhead barrier, forklifts, and red warning flash border.
   */
  render(ctx, wind) {
    if (!this.active) return;

    ctx.save();

    // 1. Animated wind streaks when wind has noticeable speed
    const strength = Math.min(1, Math.abs(wind.speedKnots) / 14);
    if (strength > 0.12) {
      const dir = wind.speedKnots >= 0 ? 1 : -1;
      ctx.lineWidth = 1.4;
      for (const s of this.windStreaks) {
        ctx.strokeStyle = `rgba(210, 232, 248, ${s.alpha * strength})`;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + s.len * dir * (0.5 + 0.5 * strength), s.y + 1.5);
        ctx.stroke();
      }
    }

    // 2. Restricted dock hazard zone visual overlay
    const rz = this.restrictedDockZone;
    const pulse = 0.25 + 0.2 * Math.sin(this.elapsed * 4.5);
    ctx.fillStyle = `rgba(255, 91, 77, ${pulse * 0.35})`;
    ctx.fillRect(rz.left, rz.top, rz.right - rz.left, rz.bottom - rz.top);
    ctx.strokeStyle = `rgba(255, 91, 77, ${0.5 + pulse})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(rz.left, rz.top, rz.right - rz.left, rz.bottom - rz.top);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(255, 130, 118, 0.88)';
    ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RESTRICTED AREA', (rz.left + rz.right) / 2, rz.top + 14);

    // 3. Moving overhead industrial hazard beam
    const ob = this.overheadBarrier;
    const obX = ob.x - ob.width / 2;
    const obY = ob.y - ob.height / 2;
    ctx.fillStyle = '#242e38';
    ctx.fillRect(obX, obY, ob.width, ob.height);
    ctx.fillStyle = '#f5b041';
    for (let sx = obX + 4; sx < obX + ob.width - 4; sx += 14) {
      ctx.fillRect(sx, obY + 2, 7, ob.height - 4);
    }
    ctx.strokeStyle = '#ff6959';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(obX, obY, ob.width, ob.height);

    // Small blinking beacon on moving obstacle
    const on = Math.sin(this.elapsed * 8) > 0;
    ctx.fillStyle = on ? '#ff6959' : '#6e2820';
    ctx.beginPath();
    ctx.arc(ob.x, obY - 4, 3, 0, Math.PI * 2);
    ctx.fill();

    // 4. Render moving forklifts
    for (const fl of this.forklifts) {
      fl.render(ctx);
    }

    // 5. Screen-edge warning flash pulse on hazard impact
    if (this.warningFlashTimer > 0) {
      const a = (this.warningFlashTimer / 0.85) * 0.45;
      ctx.strokeStyle = `rgba(255, 82, 66, ${a})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 1270, 710);
    }

    ctx.restore();
  }
}

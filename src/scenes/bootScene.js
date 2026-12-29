import { BaseScene } from './baseScene.js';
import { GAME_CONFIG } from '../core/config.js';
import { HarbourEnvironment } from '../environment/harbourEnvironment.js';
import { CraneVehicle } from '../entities/craneVehicle.js';
import { CargoManager } from '../systems/cargoManager.js';
import { CargoStabilitySystem, STABILITY_BONUS_POINTS } from '../systems/cargoStability.js';
import { CollisionSystem } from '../systems/collisionSystem.js';
import { HUD } from '../ui/hud.js';

/**
 * Main scene displaying the Phase 2 Harbour Environment, Phase 3 Crane Vehicle,
 * and Phase 4 responsive movement system (acceleration, deceleration, braking,
 * SHIFT precision mode, R restart, and ESC pause).
 */
export class BootScene extends BaseScene {
  constructor(game) {
    super(game);
    this.environment = new HarbourEnvironment();
    this.crane = new CraneVehicle({
      id: 'crane-g0775',
      x: 570,
      y: 664,
      scale: 1,
      facing: 1,
      boomAngleDeg: 31,
      boomLength: 250,
      cableLength: 104,
    });
    this.cargoManager = new CargoManager();
    this.stability = new CargoStabilitySystem();
    this.collisions = new CollisionSystem();
    this.stabilityState = {
      stability: 100,
      zone: 'STABLE',
      color: '#3ecf8e',
      criticalProgress: 0,
    };
    this.hud = new HUD();
    this.paused = false;
  }

  enter() {
    this.paused = false;
  }

  restart() {
    this.crane.reset();
    this.cargoManager.reset();
    this.stability.reset();
    this.collisions.reset();
    this.stabilityState = {
      stability: 100,
      zone: 'STABLE',
      color: '#3ecf8e',
      criticalProgress: 0,
    };
    this.paused = false;
  }

  update(dt) {
    const input = this.game.inputSystem;

    // Edge-triggered pause (ESC) and restart (R)
    if (input.wasKeyJustPressed('Escape')) {
      this.paused = !this.paused;
    }

    if (input.wasKeyJustPressed('KeyR')) {
      this.restart();
    }

    if (!this.paused) {
      this.environment.update(dt);

      let driveDir = 0;
      if (input.isKeyDown('ArrowLeft') || input.isKeyDown('KeyA')) driveDir -= 1;
      if (input.isKeyDown('ArrowRight') || input.isKeyDown('KeyD')) driveDir += 1;

      let hoistDir = 0;
      if (input.isKeyDown('ArrowUp') || input.isKeyDown('KeyW')) hoistDir -= 1;
      if (input.isKeyDown('ArrowDown') || input.isKeyDown('KeyS')) hoistDir += 1;

      const precision = input.isShiftDown();
      this.crane.applyDriveInput(driveDir, dt, { precision });
      this.crane.applyHoistInput(hoistDir, dt, { precision });

      // Keep crane clearance & pendulum mass synced with carried cargo
      const carried = this.cargoManager.attachedCargo;
      this.crane.attachedCargoHeight = carried ? carried.height : 0;
      this.crane.attachedCargoWeightTons = carried ? carried.weightTons : 0;

      this.crane.update(dt);

      const hookPos = this.crane.getHookWorldPosition();
      if (input.wasKeyJustPressed('Space')) {
        if (this.cargoManager.attachedCargo) {
          this.cargoManager.tryReleaseOrDeliverCargo(
            this.stabilityState,
            this.crane.physics.angleDegrees
          );
        } else {
          this.cargoManager.tryAttachCargo(hookPos);
        }
        const nowCarried = this.cargoManager.attachedCargo;
        this.crane.attachedCargoHeight = nowCarried ? nowCarried.height : 0;
        this.crane.attachedCargoWeightTons = nowCarried ? nowCarried.weightTons : 0;
      }

      this.cargoManager.update(dt, hookPos, this.crane.physics.cargoTilt);

      // Phase 11: Collision detection across boundaries, cargo, dock, obstacles & restricted zones
      const collisionResult = this.collisions.update(dt, this.crane, this.cargoManager);
      if (collisionResult.penalty > 0) {
        this.cargoManager.score = Math.max(0, this.cargoManager.score - collisionResult.penalty);
      }
      if (collisionResult.triggerDrop) {
        this.cargoManager.dropFailedCargo();
        this.crane.attachedCargoHeight = 0;
        this.crane.attachedCargoWeightTons = 0;
      } else if (collisionResult.warnings.length > 0) {
        this.cargoManager.notify(collisionResult.warnings[0], '#ff6959', 2.2);
      }

      // Continuous cargo stability monitoring & gameplay impact
      const hasCargo = Boolean(this.cargoManager.attachedCargo);
      this.stabilityState = this.stability.update(dt, {
        hasCargo,
        swingAngleDeg: this.crane.physics.angleDegrees,
        angularVelocity: this.crane.physics.angularVelocity,
        speedRatio: Math.min(1, Math.abs(this.crane.vx) / this.crane.maxSpeed),
        isBraking: this.crane.isBraking,
      });

      const { events } = this.stabilityState;
      if (events.cargoFailed) {
        this.cargoManager.dropFailedCargo();
        this.crane.attachedCargoHeight = 0;
        this.crane.attachedCargoWeightTons = 0;
      } else if (events.warnDanger) {
        this.cargoManager.notify('DANGER: CRITICAL INSTABILITY — STEADY CRANE!', '#ff5b4d', 2.4);
      } else if (events.warnModerate) {
        this.cargoManager.notify('WARNING: MODERATE SWING — REDUCE SPEED', '#f5b041', 2.1);
      } else if (events.steadyBonus) {
        this.cargoManager.awardSteadyBonus(STABILITY_BONUS_POINTS);
      }
    }

    // Clear single-frame key-press events at the end of every update
    input.endFrame();
  }

  render(ctx) {
    // 1. Full single-screen 2D harbour port environment
    this.environment.render(ctx);

    // 2. Cargo pickup/delivery zones and shipping containers
    this.cargoManager.render(ctx);

    // 3. Reusable industrial harbour crane vehicle on the operational apron
    this.crane.render(ctx);

    // 4. Corner badges & live telemetry
    this._drawTitleBadge(ctx);
    this.hud.render(ctx, this.game.metrics);
    this.hud.renderStabilityMeter(ctx, this.stabilityState, Boolean(this.cargoManager.attachedCargo));
    this.hud.renderCargoStatus(ctx, this.cargoManager.getStatusSummary());
    this.hud.renderNotification(ctx, this.cargoManager.notification);
    this.hud.renderCraneStatus(ctx, this.crane);
    this._drawControlHint(ctx);

    // 4. Pause overlay when ESC is toggled
    if (this.paused) {
      this._drawPauseOverlay(ctx);
    }
  }

  _drawTitleBadge(ctx) {
    const { LOGICAL_WIDTH: w, COLORS, TITLE, VERSION } = GAME_CONFIG;
    const badgeW = 292;
    const badgeH = 44;
    const x = w - badgeW - 24;
    const y = 18;

    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = COLORS.hudBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, badgeW, badgeH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(TITLE, x + badgeW - 14, y + 17);

    ctx.fillStyle = COLORS.accent;
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`PHASE 11  •  COLLISION SYSTEM  •  v${VERSION}`, x + badgeW - 14, y + 32);
    ctx.restore();
  }

  _drawControlHint(ctx) {
    const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h, COLORS } = GAME_CONFIG;
    const hintW = 682;
    const hintH = 28;
    const x = w - hintW - 20;
    const y = h - hintH - 14;

    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = COLORS.hudBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, hintW, hintH, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'A/D or ←/→: Drive  •  W/S or ↑/↓: Hook  •  SPACE: Attach/Deliver  •  SHIFT: Precision  •  R: Restart  •  ESC: Pause',
      x + hintW / 2,
      y + hintH / 2 + 0.5
    );
    ctx.restore();
  }

  _drawPauseOverlay(ctx) {
    const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h, COLORS } = GAME_CONFIG;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 12, 18, 0.56)';
    ctx.fillRect(0, 0, w, h);

    const cardW = 340;
    const cardH = 128;
    const cx = (w - cardW) / 2;
    const cy = (h - cardH) / 2 - 20;

    ctx.fillStyle = 'rgba(13, 24, 36, 0.94)';
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLORS.accent;
    ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PAUSED', w / 2, cy + 44);

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('ESC: Resume   •   R: Restart Crane', w / 2, cy + 86);
    ctx.restore();
  }
}

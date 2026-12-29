import { BaseScene } from './baseScene.js';
import { GAME_CONFIG } from '../core/config.js';
import { HarbourEnvironment } from '../environment/harbourEnvironment.js';
import { CraneVehicle } from '../entities/craneVehicle.js';
import { CargoManager } from '../systems/cargoManager.js';
import { CargoStabilitySystem, STABILITY_BONUS_POINTS } from '../systems/cargoStability.js';
import { CollisionSystem } from '../systems/collisionSystem.js';
import { TrainingTutorial } from '../systems/trainingTutorial.js';
import { WindSystem } from '../systems/windSystem.js';
import { HazardSystem } from '../systems/hazardSystem.js';
import { ProgressionManager } from '../systems/progressionManager.js';
import { AudioSystem } from '../systems/audioSystem.js';
import { EffectsSystem } from '../systems/effectsSystem.js';
import { MenuSystem } from '../ui/menuSystem.js';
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
    this.tutorial = new TrainingTutorial();
    this.wind = new WindSystem();
    this.hazards = new HazardSystem();
    this.progression = new ProgressionManager();
    this.audio = new AudioSystem();
    this.effects = new EffectsSystem();
    this.menu = new MenuSystem();
    this.level = 1;
    this.timeRemaining = 120;
    this.lives = 3;
    this.levelComplete = false;
    this.levelFailed = false;
    this._wasPointerDown = false;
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

  loadLevel(level = 1) {
    const targetLevel = level === 2 ? 2 : 1;
    if (targetLevel === 2 && !this.progression.isLevelUnlocked(2)) {
      this.cargoManager.notify('LOCKED — COMPLETE LEVEL 1 FIRST TO UNLOCK LEVEL 2', '#f5b041', 2.6);
      return;
    }
    this.level = targetLevel;
    this.cargoManager.setLevel(this.level);
    this.crane.reset();
    this.stability.reset();
    this.stabilityState = {
      stability: 100,
      zone: 'STABLE',
      color: '#3ecf8e',
      criticalProgress: 0,
    };
    this.collisions.reset();
    this.effects.reset();
    this.tutorial.reset(this.crane.x, this.crane.cableLength);
    this.wind.reset(this.level === 2);
    this.hazards.reset(this.level === 2);
    this.levelComplete = false;
    this.levelFailed = false;
    this._wasPointerDown = false;
    this.paused = false;
    this.menu.setScreen('playing');

    if (this.level === 2) {
      this.timeRemaining = 120;
      this.lives = 3;
      this.cargoManager.notify('LEVEL 2: DELIVER ALL 3 CONTAINERS — WATCH WIND & HAZARDS!', '#f5b041', 3.4);
    }
  }

  restart() {
    this.loadLevel(this.level);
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

    // Handle clickable Menu & HUD buttons
    if (input.pointer.isDown && !this._wasPointerDown) {
      this.audio.startAmbience();
      if (this.menu.activeScreen !== 'playing') {
        const action = this.menu.handleClick(input.pointer.x, input.pointer.y);
        if (action) this.audio.playButtonClick();
        if (action === 'play' || action === 'start_level_1') this.loadLevel(1);
        else if (action === 'start_level_2') this.loadLevel(2);
        else if (action === 'levels') this.menu.setScreen('levels');
        else if (action === 'instructions') this.menu.setScreen('instructions');
        else if (action === 'toggle_sound') {
          this.menu.soundEnabled = !this.menu.soundEnabled;
          this.audio.setEnabled(this.menu.soundEnabled);
        } else if (action === 'main') {
          this.paused = false;
          this.menu.setScreen('main');
        } else if (action === 'resume') {
          this.paused = false;
          this.menu.setScreen('playing');
        } else if (action === 'restart') {
          this.loadLevel(this.level);
        }
      } else {
        const hudAction = this.hud.handlePointerDown(input.pointer.x, input.pointer.y);
        if (hudAction === 'pause') {
          this.paused = !this.paused;
          this.menu.setScreen(this.paused ? 'paused' : 'playing');
        } else if (hudAction === 'restart') {
          this.restart();
        }
      }
    }
    this._wasPointerDown = input.pointer.isDown;

    // Level switching: 1 = Training, 2 = Challenge, N = Next Level
    if (input.wasKeyJustPressed('Digit1')) {
      this.loadLevel(1);
    } else if (input.wasKeyJustPressed('Digit2')) {
      this.loadLevel(2);
    } else if (input.wasKeyJustPressed('KeyN') && this.level === 1 && this.levelComplete) {
      this.loadLevel(2);
    }

    if (this.menu.activeScreen === 'playing' && !this.paused && !this.levelComplete && !this.levelFailed) {
      this.environment.update(dt);
      this.wind.update(dt);

      // Level 2 countdown timer
      if (this.level === 2) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.timeRemaining <= 0) {
          this.levelFailed = true;
          this.cargoManager.notify('TIME EXPIRED! PRESS R TO RETRY', '#ff5b4d', 4.0);
        }
      }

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

      this.crane.update(dt, this.wind.getSwingTorque());
      this.effects.update(dt);

      if (Math.abs(this.crane.vx) > 12) this.audio.playEngineHum();
      if (Math.abs(this.crane.cableVelocity) > 8) this.audio.playHookMove();

      // Phase 14: Update Level 2 hazards (forklifts, moving gantry beam, wind streaks, restricted zone)
      const hazardResult = this.hazards.update(dt, this.wind, this.crane, this.cargoManager);
      if (hazardResult.penalty > 0) {
        this.cargoManager.score = Math.max(0, this.cargoManager.score - hazardResult.penalty);
      }
      if (hazardResult.livesLost > 0) {
        this.lives = Math.max(0, this.lives - hazardResult.livesLost);
        if (this.lives <= 0) this.levelFailed = true;
      }
      if (hazardResult.warning) {
        this.cargoManager.notify(hazardResult.warning, '#ff5b4d', 2.4);
      }

      const hookPos = this.crane.getHookWorldPosition();
      if (input.wasKeyJustPressed('Space')) {
        if (this.cargoManager.attachedCargo) {
          const deliveredCargo = this.cargoManager.attachedCargo;
          const ok = this.cargoManager.tryReleaseOrDeliverCargo(
            this.stabilityState,
            this.crane.physics.angleDegrees
          );
          if (ok) {
            this.audio.playDeliverySuccess();
            this.effects.spawnDeliveryBurst(
              deliveredCargo.x + deliveredCargo.width / 2,
              deliveredCargo.y + deliveredCargo.height / 2
            );
          } else {
            this.audio.playRelease();
          }
        } else {
          const ok = this.cargoManager.tryAttachCargo(hookPos);
          if (ok) this.audio.playAttach();
          else this.audio.playCollision();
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
        this.audio.playCollision();
        this.effects.spawnSparks(hookPos.x, hookPos.y, 12, '#ff6959');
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
        if (this.level === 2) {
          this.lives = Math.max(0, this.lives - 1);
          if (this.lives <= 0) this.levelFailed = true;
        }
      } else if (events.warnDanger) {
        this.cargoManager.notify('DANGER: CRITICAL INSTABILITY — STEADY CRANE!', '#ff5b4d', 2.4);
      } else if (events.warnModerate) {
        this.cargoManager.notify('WARNING: MODERATE SWING — REDUCE SPEED', '#f5b041', 2.1);
      } else if (events.steadyBonus) {
        this.cargoManager.awardSteadyBonus(STABILITY_BONUS_POINTS);
      }

      // Check win condition / tutorial & persist best score / unlock Level 2
      const summary = this.cargoManager.getStatusSummary();
      if (summary.delivered >= summary.total && !this.levelComplete) {
        this.levelComplete = true;
        this.progression.recordLevelComplete(this.level, this.cargoManager.score);
      }
      if (this.level === 1) {
        this.tutorial.update(dt, {
          crane: this.crane,
          cargoManager: this.cargoManager,
          stabilityState: this.stabilityState,
        });
      }
    }

    // Clear single-frame key-press events at the end of every update
    input.endFrame();
  }

  render(ctx) {
    // 1. Full single-screen 2D harbour port environment
    this.environment.render(ctx);

    // 2. Cargo pickup/delivery zones, hazards, and shipping containers
    this.cargoManager.render(ctx);
    this.hazards.render(ctx, this.wind);
    if (this.level === 1) {
      this.tutorial.renderHighlights(ctx, this.cargoManager);
    }

    // 3. Reusable industrial harbour crane vehicle & particle effects
    this.crane.render(ctx);
    this.effects.render(ctx);

    // 4. Industrial HUD & live telemetry (non-overlapping top/bottom edges)
    const summary = this.cargoManager.getStatusSummary();
    const objective =
      this.level === 2
        ? `OBJ: Deliver ${summary.total - summary.delivered} left (${Math.round(this.timeRemaining)}s)`
        : `OBJ: Deliver ${summary.delivered}/${summary.total} cargo`;

    this.hud.render(ctx, this.game.metrics);
    this.hud.renderStabilityMeter(ctx, this.stabilityState, Boolean(this.cargoManager.attachedCargo));
    this.hud.renderTopStatusBar(ctx, {
      level: this.level,
      summary,
      timeRemaining: this.timeRemaining,
      lives: this.lives,
      objective,
    });
    this.hud.renderActionButtons(ctx, this.paused);
    if (this.level === 1) {
      this.tutorial.renderBanner(ctx, GAME_CONFIG.LOGICAL_WIDTH);
    } else {
      this._drawLevel2Hud(ctx);
    }
    this.hud.renderNotification(ctx, this.cargoManager.notification);
    this.hud.renderCraneStatus(ctx, this.crane);
    this._drawControlHint(ctx);

    // 5. Menu / Pause / Victory / Game Over screen overlays
    if (this.levelComplete) {
      this.menu.setScreen(this.level === 2 ? 'victory' : 'complete');
    } else if (this.levelFailed) {
      this.menu.setScreen('gameover');
    } else if (this.paused && this.menu.activeScreen === 'playing') {
      this.menu.setScreen('paused');
    } else if (!this.paused && this.menu.activeScreen === 'paused') {
      this.menu.setScreen('playing');
    }

    if (this.menu.activeScreen !== 'playing') {
      this.menu.render(ctx, {
        level: this.level,
        score: this.cargoManager.score,
        bestScore: this.progression.getBestScore(this.level),
        best1: this.progression.getBestScore(1),
        best2: this.progression.getBestScore(2),
        level2Unlocked: this.progression.isLevelUnlocked(2),
        delivered: summary.delivered,
        total: summary.total,
        accuracy: summary.total > 0 ? Math.round((summary.delivered / summary.total) * 100) : 0,
        timeRemaining: this.timeRemaining,
        lives: this.lives,
      });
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
    const badgeText =
      this.level === 2
        ? `LEVEL 2  •  CHALLENGE  •  v${VERSION}`
        : `LEVEL 1  •  HARBOUR TRAINING  •  v${VERSION}`;
    ctx.fillText(badgeText, x + badgeW - 14, y + 32);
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

  _drawLevel2Hud(ctx) {
    const { LOGICAL_WIDTH: w, COLORS } = GAME_CONFIG;
    const panelW = 398;
    const panelH = 30;
    const x = Math.round((w - panelW) / 2);
    const y = 60;

    const mins = Math.floor(this.timeRemaining / 60);
    const secs = Math.floor(this.timeRemaining % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const windDir = this.wind.speedKnots >= 0 ? '→' : '←';
    const windStr = `${Math.abs(this.wind.speedKnots).toFixed(1)} kt ${windDir}`;

    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = this.timeRemaining < 20 ? '#ff5b4d' : COLORS.hudBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, panelW, panelH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.timeRemaining < 20 ? '#ff6959' : COLORS.textPrimary;
    ctx.fillText(
      `TIME: ${timeStr}   •   LIVES: ${this.lives}/3   •   WIND: ${windStr}`,
      x + panelW / 2,
      y + panelH / 2 + 0.5
    );
    ctx.restore();
  }

  _drawLevelCompleteOverlay(ctx) {
    const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h, COLORS } = GAME_CONFIG;
    const summary = this.cargoManager.getStatusSummary();

    ctx.save();
    ctx.fillStyle = 'rgba(6, 12, 18, 0.58)';
    ctx.fillRect(0, 0, w, h);

    const cardW = 440;
    const cardH = 170;
    const cx = (w - cardW) / 2;
    const cy = (h - cardH) / 2 - 20;

    ctx.fillStyle = 'rgba(13, 26, 38, 0.96)';
    ctx.strokeStyle = COLORS.statusOk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLORS.statusOk;
    ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`LEVEL ${this.level} COMPLETE!`, w / 2, cy + 44);

    const bestScore = this.progression.getBestScore(this.level);
    const accuracy = summary.total > 0 ? Math.round((summary.delivered / summary.total) * 100) : 0;
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '700 13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `DELIVERED: ${summary.delivered}/${summary.total} (${accuracy}%)  •  SCORE: ${summary.score}  •  BEST: ${bestScore}`,
      w / 2,
      cy + 86
    );

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    const prompt =
      this.level === 1
        ? 'Press N (or 2) for Level 2 Challenge   •   R: Replay'
        : 'Press R to Replay Level 2   •   1: Level 1 Training';
    ctx.fillText(prompt, w / 2, cy + 128);
    ctx.restore();
  }

  _drawLevelFailedOverlay(ctx) {
    const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h, COLORS } = GAME_CONFIG;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 12, 18, 0.62)';
    ctx.fillRect(0, 0, w, h);

    const cardW = 420;
    const cardH = 160;
    const cx = (w - cardW) / 2;
    const cy = (h - cardH) / 2 - 20;

    ctx.fillStyle = 'rgba(28, 12, 14, 0.96)';
    ctx.strokeStyle = '#ff5b4d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#ff5b4d';
    ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('LEVEL 2 FAILED', w / 2, cy + 44);

    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `SCORE: ${this.cargoManager.score}  •  LIVES: ${this.lives}/3`,
      w / 2,
      cy + 84
    );

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R to Retry   •   1: Level 1 Training', w / 2, cy + 122);
    ctx.restore();
  }
}

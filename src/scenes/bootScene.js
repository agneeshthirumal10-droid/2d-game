import { BaseScene } from './baseScene.js';
import { GAME_CONFIG } from '../core/config.js';
import { HarbourEnvironment } from '../environment/harbourEnvironment.js';
import { HUD } from '../ui/hud.js';

/**
 * Initial scene displaying the complete Phase 2 Harbour Environment,
 * with live loop/delta-time HUD telemetry and a compact corner title badge.
 */
export class BootScene extends BaseScene {
  constructor(game) {
    super(game);
    this.environment = new HarbourEnvironment();
    this.hud = new HUD();
  }

  update(dt) {
    this.environment.update(dt);
  }

  render(ctx) {
    // 1. Full single-screen 2D harbour port environment
    this.environment.render(ctx);

    // 2. Subtle top-right title badge so the harbour stays unobstructed
    this._drawTitleBadge(ctx);

    // 3. Foundation telemetry HUD (top-left)
    this.hud.render(ctx, this.game.metrics);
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
    ctx.fillText(`PHASE 2  •  HARBOUR ENVIRONMENT  •  v${VERSION}`, x + badgeW - 14, y + 32);
    ctx.restore();
  }
}

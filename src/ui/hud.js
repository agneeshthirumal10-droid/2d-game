import { GAME_CONFIG } from '../core/config.js';

/**
 * Minimal HUD module displaying foundation telemetry (loop status, FPS, delta-time).
 * Expand this module when gameplay HUD elements (load, fuel, timer, controls) are added.
 */
export class HUD {
  constructor() {
    this.visible = GAME_CONFIG.SHOW_DEBUG_HUD;
  }

  /**
   * Render the foundation telemetry bar.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ fps: number, dtMs: number, elapsed: number, logicalWidth: number }} metrics
   */
  render(ctx, metrics) {
    if (!this.visible) return;

    const { COLORS } = GAME_CONFIG;
    const x = 24;
    const y = 20;
    const height = 34;
    const width = 340;

    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = COLORS.hudBorder;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    // Live heartbeat dot
    const pulse = 0.65 + 0.35 * Math.sin(metrics.elapsed * 4);
    ctx.fillStyle = COLORS.statusOk;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(x + 18, y + height / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Telemetry text
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const fpsText = `FPS: ${String(metrics.fps).padStart(2, '0')}`;
    const dtText = `DT: ${metrics.dtMs.toFixed(1)} ms`;
    const resText = `${GAME_CONFIG.LOGICAL_WIDTH}x${GAME_CONFIG.LOGICAL_HEIGHT}`;

    ctx.fillText(`LOOP OK  |  ${fpsText}  |  ${dtText}  |  ${resText}`, x + 32, y + height / 2 + 0.5);
    ctx.restore();
  }
}

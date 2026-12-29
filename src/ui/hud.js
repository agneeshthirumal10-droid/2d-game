import { GAME_CONFIG } from '../core/config.js';

/**
 * Minimal HUD module displaying foundation telemetry and Phase 4 crane drive status
 * (speed, mode: NORMAL / PRECISION / BRAKE, and pause indicator).
 */
export class HUD {
  constructor() {
    this.visible = GAME_CONFIG.SHOW_DEBUG_HUD;
  }

  /**
   * Render the top-left loop telemetry bar.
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

  /**
   * Render the compact top-center cargo manifest & score pill.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ total: number, waiting: number, attached: number, delivered: number, totalWeightTons: number, score: number }} summary
   */
  renderCargoStatus(ctx, summary) {
    const { LOGICAL_WIDTH: w, COLORS } = GAME_CONFIG;
    const panelW = 398;
    const panelH = 34;
    const x = Math.round((w - panelW) / 2);
    const y = 20;

    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = COLORS.hudBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, panelW, panelH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    ctx.fillStyle = COLORS.textPrimary;
    const label =
      `SCORE: ${summary.score}  •  ` +
      `CARGO: ${summary.delivered}/${summary.total}  •  ` +
      `${summary.waiting} WAIT  •  ${summary.totalWeightTons.toFixed(1)}T`;
    ctx.fillText(label, x + panelW / 2, y + panelH / 2 + 0.5);
    ctx.restore();
  }

  /**
   * Render the visual cargo stability meter right beneath the top-left loop telemetry bar.
   * Green = STABLE (>=70%), Yellow = MODERATE (35-69%), Red = DANGER (<35%).
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ stability: number, zone: string, color: string, criticalProgress: number }} state
   * @param {boolean} hasCargo
   */
  renderStabilityMeter(ctx, state, hasCargo) {
    const { COLORS } = GAME_CONFIG;
    const x = 24;
    const y = 62;
    const w = 340;
    const h = 44;

    const pct = Math.round(state.stability);
    const ratio = Math.max(0, Math.min(1, state.stability / 100));
    const displayColor = hasCargo ? state.color : 'rgba(159, 179, 200, 0.45)';
    const statusLabel = hasCargo ? state.zone : 'NO LOAD';

    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = hasCargo && state.zone === 'DANGER' ? state.color : COLORS.hudBorder;
    ctx.lineWidth = hasCargo && state.zone === 'DANGER' ? 1.5 : 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Header label
    ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.textSecondary;
    ctx.fillText('CARGO STABILITY', x + 12, y + 14);

    // Percentage + zone tag
    ctx.textAlign = 'right';
    ctx.fillStyle = hasCargo ? state.color : COLORS.textSecondary;
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${pct}%  •  ${statusLabel}`, x + w - 12, y + 14);

    // Visual meter track
    const trackX = x + 12;
    const trackY = y + 26;
    const trackW = w - 24;
    const trackH = 8;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.roundRect(trackX, trackY, trackW, trackH, 4);
    ctx.fill();

    // Filled stability bar
    if (ratio > 0.01) {
      ctx.fillStyle = displayColor;
      ctx.beginPath();
      ctx.roundRect(trackX, trackY, Math.max(6, trackW * ratio), trackH, 4);
      ctx.fill();
    }

    // Critical failure countdown overlay when in deep danger (<18%)
    if (hasCargo && state.criticalProgress > 0.01) {
      ctx.fillStyle = 'rgba(255, 91, 77, 0.85)';
      ctx.fillRect(trackX, trackY + trackH + 2, trackW * state.criticalProgress, 2);
    }

    ctx.restore();
  }

  /**
   * Render a crisp fading notification toast beneath the top-center HUD pill.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ text: string, color: string, timer: number, duration: number } | null} notification
   */
  renderNotification(ctx, notification) {
    if (!notification) return;

    const { LOGICAL_WIDTH: w, COLORS } = GAME_CONFIG;
    const fade = Math.min(1, notification.timer / 0.45);

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    const textW = ctx.measureText(notification.text).width;
    const panelW = Math.max(240, textW + 36);
    const panelH = 30;
    const x = Math.round((w - panelW) / 2);
    const y = 62;

    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = notification.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, panelW, panelH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = notification.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(notification.text, x + panelW / 2, y + panelH / 2 + 0.5);
    ctx.restore();
  }

  /**
   * Render the compact bottom-left crane movement readout.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../entities/craneVehicle.js').CraneVehicle} crane
   */
  renderCraneStatus(ctx, crane) {
    const { LOGICAL_HEIGHT: h, COLORS } = GAME_CONFIG;
    const x = 20;
    const y = h - 42;
    const w = 426;
    const panelH = 28;

    const absSpeed = Math.abs(crane.vx);
    const speedRatio = Math.min(1, absSpeed / crane.maxSpeed);
    const kmh = (speedRatio * 15).toFixed(1);

    const effMax = crane.getEffectiveMaxCableLength();
    const cableSpan = Math.max(1, effMax - crane.minCableLength);
    const cablePct = Math.round(((crane.cableLength - crane.minCableLength) / cableSpan) * 100);
    const swingDeg = crane.physics.angleDegrees;
    const swingText = `${swingDeg >= 0 ? '+' : ''}${swingDeg.toFixed(1)}°`;

    let modeLabel = 'NORMAL';
    let modeColor = COLORS.statusOk;
    if (crane.isBraking) {
      modeLabel = 'BRAKE';
      modeColor = '#ff6959';
    } else if (crane.isPrecision) {
      modeLabel = 'PRECISION';
      modeColor = COLORS.accent;
    }

    ctx.save();
    ctx.fillStyle = COLORS.hudBg;
    ctx.strokeStyle = COLORS.hudBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, panelH, 5);
    ctx.fill();
    ctx.stroke();

    // Speed text
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(`${kmh} KM/H`, x + 10, y + panelH / 2 + 0.5);

    // Compact speed bar
    const barX = x + 78;
    const barW = 72;
    const barH = 6;
    const barY = y + (panelH - barH) / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 3);
    ctx.fill();

    if (speedRatio > 0.01) {
      ctx.fillStyle = modeColor;
      ctx.beginPath();
      ctx.roundRect(barX, barY, Math.max(4, barW * speedRatio), barH, 3);
      ctx.fill();
    }

    // Cable extension readout
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '600 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HOOK: ${String(cablePct).padStart(3, ' ')}%`, x + 162, y + panelH / 2 + 0.5);

    // Live swing angle readout
    ctx.fillStyle = Math.abs(swingDeg) > 12 ? '#ffd45e' : COLORS.textSecondary;
    ctx.fillText(`SWING: ${swingText}`, x + 244, y + panelH / 2 + 0.5);

    // Mode badge
    ctx.textAlign = 'right';
    ctx.fillStyle = modeColor;
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(modeLabel, x + w - 10, y + panelH / 2 + 0.5);

    ctx.restore();
  }
}

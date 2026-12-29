import { GAME_CONFIG } from '../core/config.js';

/**
 * Professional canvas-based Game Menu & Screen Management System.
 * Handles layout, rendering, and click hit-testing for:
 * - Main Menu
 * - Level Selection (respecting ProgressionManager unlock state)
 * - Instructions / Tutorial Screen
 * - Sound Settings
 * - Pause Menu
 * - Level Completion / Final Victory Screen
 * - Game Over Screen
 */
export class MenuSystem {
  constructor() {
    this.activeScreen = 'main'; // 'main' | 'levels' | 'instructions' | 'tutorial' | 'sound' | 'playing' | 'paused' | 'complete' | 'gameover' | 'victory'
    this.buttons = [];
    this.soundEnabled = true;
  }

  setScreen(screen) {
    this.activeScreen = screen;
    this.buttons = [];
  }

  /**
   * Handle normalized pointer click (0..1). Returns the clicked button's action id or null.
   */
  handleClick(normX, normY) {
    const px = normX * GAME_CONFIG.LOGICAL_WIDTH;
    const py = normY * GAME_CONFIG.LOGICAL_HEIGHT;
    for (const b of this.buttons) {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        return b.action;
      }
    }
    return null;
  }

  _drawCard(ctx, w, h, borderColor = GAME_CONFIG.COLORS.accent) {
    const cw = GAME_CONFIG.LOGICAL_WIDTH;
    const ch = GAME_CONFIG.LOGICAL_HEIGHT;
    ctx.fillStyle = 'rgba(6, 12, 18, 0.72)';
    ctx.fillRect(0, 0, cw, ch);

    const x = Math.round((cw - w) / 2);
    const y = Math.round((ch - h) / 2);

    ctx.fillStyle = 'rgba(12, 24, 36, 0.96)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();

    return { x, y, w, h };
  }

  _drawButton(ctx, x, y, w, h, label, action, { primary = false, disabled = false } = {}) {
    this.buttons.push({ x, y, w, h, action });

    ctx.save();
    if (disabled) {
      ctx.fillStyle = 'rgba(40, 52, 64, 0.55)';
      ctx.strokeStyle = 'rgba(148, 179, 206, 0.2)';
    } else if (primary) {
      ctx.fillStyle = '#f5b041';
      ctx.strokeStyle = '#ffd478';
    } else {
      ctx.fillStyle = 'rgba(24, 42, 60, 0.92)';
      ctx.strokeStyle = 'rgba(148, 179, 206, 0.45)';
    }
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = disabled ? '#7f93a6' : primary ? '#0e1924' : '#e6eef6';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  render(ctx, context = {}) {
    this.buttons = [];
    if (this.activeScreen === 'playing') return;

    const { COLORS } = GAME_CONFIG;
    ctx.save();

    if (this.activeScreen === 'main') {
      const card = this._drawCard(ctx, 440, 360);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = COLORS.accent;
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('2D VEHICLE SIMULATION  •  v' + GAME_CONFIG.VERSION, card.x + card.w / 2, card.y + 38);

      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('HARBOUR CRANE', card.x + card.w / 2, card.y + 72);

      const bx = card.x + 70;
      const bw = 300;
      this._drawButton(ctx, bx, card.y + 114, bw, 42, '▶  PLAY GAME', 'play', { primary: true });
      this._drawButton(ctx, bx, card.y + 168, bw, 40, 'LEVEL SELECTION', 'levels');
      this._drawButton(ctx, bx, card.y + 220, bw, 40, 'INSTRUCTIONS & TUTORIAL', 'instructions');
      this._drawButton(
        ctx,
        bx,
        card.y + 272,
        bw,
        40,
        `SOUND: ${this.soundEnabled ? 'ON' : 'OFF'}`,
        'toggle_sound'
      );
    } else if (this.activeScreen === 'levels') {
      const unlocked2 = Boolean(context.level2Unlocked);
      const card = this._drawCard(ctx, 460, 300);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.accent;
      ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('SELECT LEVEL', card.x + card.w / 2, card.y + 42);

      const bx = card.x + 55;
      const bw = 350;
      this._drawButton(
        ctx,
        bx,
        card.y + 88,
        bw,
        52,
        `LEVEL 1: TRAINING   •   BEST: ${context.best1 || 0}`,
        'start_level_1',
        { primary: true }
      );
      this._drawButton(
        ctx,
        bx,
        card.y + 156,
        bw,
        52,
        unlocked2
          ? `LEVEL 2: CHALLENGE   •   BEST: ${context.best2 || 0}`
          : '🔒 LEVEL 2: CHALLENGE (COMPLETE LVL 1)',
        'start_level_2',
        { disabled: !unlocked2 }
      );
      this._drawButton(ctx, card.x + 140, card.y + 228, 180, 38, '←  BACK', 'main');
    } else if (this.activeScreen === 'instructions' || this.activeScreen === 'tutorial') {
      const card = this._drawCard(ctx, 520, 356);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.accent;
      ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('INSTRUCTIONS & CONTROLS', card.x + card.w / 2, card.y + 38);

      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      const lines = [
        'A / D  or  ← / →   —  Drive crane left / right',
        'W / S  or  ↑ / ↓   —  Raise / lower lifting hook',
        'SPACE              —  Attach cargo / Release in delivery zone',
        'SHIFT              —  Precision low-speed movement',
        'ESC                —  Pause / resume game',
        'R                  —  Restart current level',
        '',
        'SCORING:  +50 Pickup  •  +200 Delivery  •  +100 Perfect',
        '          +50 Fast Delivery  •  -50 Collision Penalty',
      ];
      lines.forEach((line, i) => {
        ctx.fillText(line, card.x + 44, card.y + 88 + i * 24);
      });

      this._drawButton(ctx, card.x + 170, card.y + 298, 180, 38, '←  BACK', 'main');
    } else if (this.activeScreen === 'paused') {
      const card = this._drawCard(ctx, 360, 260);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.accent;
      ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('PAUSED', card.x + card.w / 2, card.y + 44);

      const bx = card.x + 60;
      const bw = 240;
      this._drawButton(ctx, bx, card.y + 84, bw, 40, '▶  RESUME', 'resume', { primary: true });
      this._drawButton(ctx, bx, card.y + 136, bw, 40, '↻  RESTART LEVEL', 'restart');
      this._drawButton(ctx, bx, card.y + 188, bw, 40, 'MAIN MENU', 'main');
    } else if (this.activeScreen === 'complete' || this.activeScreen === 'victory') {
      const isFinal = this.activeScreen === 'victory';
      const card = this._drawCard(ctx, 460, 268, COLORS.statusOk);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = COLORS.statusOk;
      ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(isFinal ? 'FINAL VICTORY!' : `LEVEL ${context.level} COMPLETE!`, card.x + card.w / 2, card.y + 44);

      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `SCORE: ${context.score}   •   BEST: ${context.bestScore}   •   ACCURACY: ${context.accuracy}%`,
        card.x + card.w / 2,
        card.y + 86
      );
      ctx.fillStyle = COLORS.textSecondary;
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      const timeNote = context.level === 2 ? `   •   TIME LEFT: ${Math.round(context.timeRemaining)}s` : '';
      ctx.fillText(`DELIVERIES: ${context.delivered}/${context.total}${timeNote}`, card.x + card.w / 2, card.y + 116);

      if (!isFinal) {
        this._drawButton(ctx, card.x + 60, card.y + 158, 165, 42, 'NEXT LEVEL →', 'start_level_2', { primary: true });
        this._drawButton(ctx, card.x + 235, card.y + 158, 165, 42, 'PLAY AGAIN', 'restart');
      } else {
        this._drawButton(ctx, card.x + 60, card.y + 158, 165, 42, 'PLAY AGAIN', 'restart', { primary: true });
        this._drawButton(ctx, card.x + 235, card.y + 158, 165, 42, 'LEVEL 1', 'start_level_1');
      }
      this._drawButton(ctx, card.x + 140, card.y + 212, 180, 36, 'MAIN MENU', 'main');
    } else if (this.activeScreen === 'gameover') {
      const card = this._drawCard(ctx, 420, 236, '#ff5b4d');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ff5b4d';
      ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('GAME OVER', card.x + card.w / 2, card.y + 44);

      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`FINAL SCORE: ${context.score}   •   LIVES: ${context.lives}/3`, card.x + card.w / 2, card.y + 88);

      this._drawButton(ctx, card.x + 55, card.y + 132, 150, 42, '↻  RETRY', 'restart', { primary: true });
      this._drawButton(ctx, card.x + 215, card.y + 132, 150, 42, 'MAIN MENU', 'main');
    }

    ctx.restore();
  }
}

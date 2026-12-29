import { Entity } from './entity.js';

/**
 * Reusable harbour pad entity representing either a cargo PICKUP point
 * or a DELIVERY target zone on the dockside apron.
 */
export class CargoZone extends Entity {
  /**
   * @param {object} options
   * @param {string} options.id
   * @param {'PICKUP'|'DELIVERY'} options.kind
   * @param {string} options.label
   * @param {number} options.x - Left edge X coordinate.
   * @param {number} options.y - Ground contact Y coordinate (top of the pad).
   * @param {number} options.width
   * @param {number} [options.height=10]
   * @param {string} [options.accentColor]
   */
  constructor({
    id = 'zone-1',
    kind = 'PICKUP',
    label = 'PICKUP',
    x = 0,
    y = 588,
    width = 160,
    height = 10,
    accentColor = null,
  } = {}) {
    super({ id, x, y, width, height });
    this.kind = kind;
    this.label = label;
    this.accentColor = accentColor || (kind === 'DELIVERY' ? '#3ecf8e' : '#f5b041');
    this.active = true;
    this.elapsed = 0;
  }

  /**
   * Return the zone's landing/detection bounds extending upward above the pad.
   */
  getBounds(zoneHeight = 96) {
    return {
      left: this.x,
      right: this.x + this.width,
      top: this.y - zoneHeight,
      bottom: this.y,
      width: this.width,
      height: zoneHeight,
    };
  }

  update(dt) {
    this.elapsed += dt;
  }

  /**
   * Render the painted industrial pickup/delivery platform pad and signage marker.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { x, y, width: w, height: h, accentColor, label, kind } = this;
    const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 3.0);

    ctx.save();

    // Base concrete pad slab sitting flush on the dock apron
    ctx.fillStyle = '#202932';
    ctx.fillRect(x, y - 2, w, h + 2);

    // Subtle glowing accent strip along top face
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.72 + 0.24 * pulse;
    ctx.fillRect(x, y - 2, w, 3);
    ctx.globalAlpha = 1;

    // Corner guide brackets indicating vertical zone alignment
    const bracketH = 18;
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.45 + 0.35 * pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Left vertical bracket
    ctx.moveTo(x + 2, y - 4);
    ctx.lineTo(x + 2, y - bracketH);
    ctx.lineTo(x + 12, y - bracketH);
    // Right vertical bracket
    ctx.moveTo(x + w - 2, y - 4);
    ctx.lineTo(x + w - 2, y - bracketH);
    ctx.lineTo(x + w - 12, y - bracketH);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Stenciled painted label on pad front edge
    ctx.fillStyle = accentColor;
    ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);

    // Subtle floating target chevron above DELIVERY zone
    if (kind === 'DELIVERY') {
      const floatY = y - 34 + Math.sin(this.elapsed * 3.4) * 3;
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 7, floatY - 5);
      ctx.lineTo(x + w / 2, floatY + 2);
      ctx.lineTo(x + w / 2 + 7, floatY - 5);
      ctx.stroke();
    }

    ctx.restore();
  }
}

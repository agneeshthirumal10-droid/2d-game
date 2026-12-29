import { Entity } from './entity.js';

/**
 * Reusable 2D shipping container cargo entity for HARBOUR CRANE (G0775).
 * Includes dimensions, weight, type metadata, collision bounds, visual labels,
 * corrugated steel styling, corner castings, contact shadow, and live status badge.
 */
export class CargoContainer extends Entity {
  /**
   * @param {object} options
   * @param {string} options.id - Unique cargo ID / stencil code (e.g. 'HC-0412').
   * @param {number} options.x - Left edge X coordinate in logical world space.
   * @param {number} options.y - Top edge Y coordinate in logical world space.
   * @param {number} [options.width=72]
   * @param {number} [options.height=34]
   * @param {number} [options.weightTons=18.5]
   * @param {'STD'|'REEFER'|'HAZMAT'|'HEAVY'} [options.type='STD']
   * @param {string} [options.color='#265c85']
   * @param {string} [options.accentColor='#f5b041']
   * @param {'WAITING'|'ATTACHED'|'DELIVERED'} [options.status='WAITING']
   */
  constructor({
    id = 'HC-0001',
    x = 0,
    y = 0,
    width = 72,
    height = 34,
    weightTons = 18.5,
    type = 'STD',
    color = '#265c85',
    accentColor = '#f5b041',
    status = 'WAITING',
  } = {}) {
    super({ id, x, y, width, height });

    this.code = id;
    this.weightTons = weightTons;
    this.type = type;
    this.color = color;
    this.accentColor = accentColor;
    this.status = status;

    // Initial spawn snapshot for clean restart/reset
    this.initialState = { x, y, status };

    // Optional highlight flag when the crane hook is hovering near this container
    this.highlighted = false;
    this.aligned = false;

    // Duplicate-award guards & fast delivery timing (Phase 16)
    this.pickupAwarded = false;
    this.deliveryAwarded = false;
    this.attachedAtTime = 0;

    // Attachment snap/glow animation timer (seconds remaining)
    this.attachFlashTimer = 0;
    this.attachFlashDuration = 0.45;

    // Successful delivery celebration animation timer
    this.deliveryFlashTimer = 0;
    this.deliveryFlashDuration = 0.85;
    this.deliveryPopupText = '';
  }

  /**
   * Trigger a crisp visual lock-on pulse when the crane attaches this container.
   */
  triggerAttachAnimation() {
    this.attachFlashTimer = this.attachFlashDuration;
  }

  /**
   * Trigger an emerald confirmation flash & floating score popup on delivery.
   */
  triggerDeliveryAnimation(popupText = '+200') {
    this.deliveryFlashTimer = this.deliveryFlashDuration;
    this.deliveryPopupText = popupText;
  }

  update(dt) {
    if (this.attachFlashTimer > 0) {
      this.attachFlashTimer = Math.max(0, this.attachFlashTimer - dt);
    }
    if (this.deliveryFlashTimer > 0) {
      this.deliveryFlashTimer = Math.max(0, this.deliveryFlashTimer - dt);
    }
  }

  /**
   * Reset cargo back to its initial position and status.
   */
  reset() {
    this.x = this.initialState.x;
    this.y = this.initialState.y;
    this.vx = 0;
    this.vy = 0;
    this.rotation = 0;
    this.status = this.initialState.status;
    this.highlighted = false;
    this.aligned = false;
    this.attachFlashTimer = 0;
    this.deliveryFlashTimer = 0;
    this.deliveryPopupText = '';
    this.pickupAwarded = false;
    this.deliveryAwarded = false;
    this.attachedAtTime = 0;
  }

  /**
   * Return the axis-aligned collision bounding box (AABB) in world coordinates.
   */
  getBounds() {
    return {
      left: this.x,
      right: this.x + this.width,
      top: this.y,
      bottom: this.y + this.height,
      width: this.width,
      height: this.height,
      centerX: this.x + this.width / 2,
      centerY: this.y + this.height / 2,
    };
  }

  /**
   * Top lifting lug attachment point for the crane hook.
   */
  getPickupPoint() {
    return {
      x: this.x + this.width / 2,
      y: this.y,
    };
  }

  /**
   * Check whether a world point falls inside this container's collision bounds
   * (with optional expansion padding for forgiving hook pickup).
   */
  containsPoint(px, py, padding = 0) {
    return (
      px >= this.x - padding &&
      px <= this.x + this.width + padding &&
      py >= this.y - padding &&
      py <= this.y + this.height + padding
    );
  }

  /**
   * AABB intersection test against another bounds object.
   */
  intersects(otherBounds) {
    return (
      this.x < otherBounds.right &&
      this.x + this.width > otherBounds.left &&
      this.y < otherBounds.bottom &&
      this.y + this.height > otherBounds.top
    );
  }

  /**
   * Render the shipping container with corrugated steel ribs, corner castings,
   * stencil ID, weight badge, type tag, contact shadow, and status dot.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { width: w, height: h } = this;
    const pivotX = this.x + w / 2;
    const pivotY = this.y;

    ctx.save();

    // Rotate cleanly around the top lifting lug when carried by the crane hook
    if (this.status === 'ATTACHED' && this.rotation !== 0) {
      ctx.translate(pivotX, pivotY);
      ctx.rotate(this.rotation);
      ctx.translate(-pivotX, -pivotY);
    }

    const { x, y } = this;

    // Subtle steel lifting slings connecting hook saddle to container top corners
    if (this.status === 'ATTACHED') {
      ctx.strokeStyle = '#cbd9e6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pivotX, y - 4);
      ctx.lineTo(x + 4, y + 1);
      ctx.moveTo(pivotX, y - 4);
      ctx.lineTo(x + w - 4, y + 1);
      ctx.stroke();
    }

    // Grounded contact shadow when resting on the dock or stack
    if (this.status !== 'ATTACHED') {
      ctx.fillStyle = 'rgba(6, 12, 18, 0.45)';
      ctx.fillRect(x + 4, y + h - 2, w + 4, 6);
    }

    // Main painted steel container body
    ctx.fillStyle = this.color;
    ctx.fillRect(x, y, w, h);

    // Corrugated vertical steel ribbing
    for (let rx = x + 6; rx < x + w - 6; rx += 7) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(rx, y + 3, 2, h - 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(rx + 2, y + 3, 1.2, h - 6);
    }

    // Top and bottom steel structural frame rails
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x, y, w, 2.5);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    ctx.fillRect(x, y + h - 2.5, w, 2.5);

    // Corner twist-lock castings
    ctx.fillStyle = '#18212a';
    ctx.fillRect(x, y, 4.5, 4.5);
    ctx.fillRect(x + w - 4.5, y, 4.5, 4.5);
    ctx.fillRect(x, y + h - 4.5, 4.5, 4.5);
    ctx.fillRect(x + w - 4.5, y + h - 4.5, 4.5, 4.5);

    // Top lifting eye indicator lug
    ctx.fillStyle = '#9bb0c4';
    ctx.fillRect(x + w / 2 - 4, y - 2.5, 8, 3);

    // Optional hover/alignment highlight outline
    if (this.aligned) {
      ctx.strokeStyle = '#3ecf8e';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);

      // Subtle green target ring around the top lifting lug when ready to attach
      ctx.strokeStyle = 'rgba(62, 207, 142, 0.9)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x + w / 2, y - 1, 9, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.highlighted) {
      ctx.strokeStyle = '#ffd45e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    }

    // Expanding golden lock-on pulse right after successful attachment
    if (this.attachFlashTimer > 0) {
      const progress = 1 - this.attachFlashTimer / this.attachFlashDuration;
      const radius = 8 + progress * 28;
      const alpha = (1 - progress) * 0.95;

      ctx.strokeStyle = `rgba(255, 212, 94, ${alpha})`;
      ctx.lineWidth = 3 * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.arc(x + w / 2, y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 232, 160, ${alpha * 0.25})`;
      ctx.fillRect(x, y, w, h);
    }

    // Label backing strip for crisp readability over corrugation
    ctx.fillStyle = 'rgba(9, 17, 26, 0.56)';
    ctx.fillRect(x + 6, y + 6, w - 12, 13);

    // Stencil container code
    ctx.fillStyle = '#eef5fb';
    ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.code, x + 9, y + 12.5);

    // Weight label
    ctx.fillStyle = '#ffd45e';
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.weightTons.toFixed(1)}T`, x + 9, y + h - 8.5);

    // Type placard tag (right side)
    if (this.type === 'HAZMAT') {
      // Amber diamond hazard placard
      ctx.fillStyle = '#f5b041';
      ctx.beginPath();
      ctx.moveTo(x + w - 12, y + h - 14);
      ctx.lineTo(x + w - 7, y + h - 9);
      ctx.lineTo(x + w - 12, y + h - 4);
      ctx.lineTo(x + w - 17, y + h - 9);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(230, 238, 246, 0.78)';
      ctx.font = '700 7px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(this.type, x + w - 7, y + h - 8.5);
    }

    // Live status indicator dot (top-right corner inside label bar)
    const statusColor =
      this.status === 'DELIVERED'
        ? '#3ecf8e'
        : this.status === 'ATTACHED'
          ? '#ffd45e'
          : this.status === 'FAILED'
            ? '#ff5b4d'
            : '#7fb3d5';
    ctx.fillStyle = statusColor;
    ctx.beginPath();
    ctx.arc(x + w - 10.5, y + 12.5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Subtle red danger border when cargo failed / dropped
    if (this.status === 'FAILED') {
      ctx.strokeStyle = 'rgba(255, 91, 77, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    }

    // Expanding emerald confirmation animation & rising score popup on successful delivery
    if (this.deliveryFlashTimer > 0) {
      const progress = 1 - this.deliveryFlashTimer / this.deliveryFlashDuration;
      const alpha = (1 - progress) * 0.95;
      const expand = progress * 16;

      ctx.strokeStyle = `rgba(62, 207, 142, ${alpha})`;
      ctx.lineWidth = 3 * (1 - progress * 0.4);
      ctx.strokeRect(x - expand, y - expand * 0.6, w + expand * 2, h + expand * 1.2);

      ctx.fillStyle = `rgba(62, 207, 142, ${alpha * 0.22})`;
      ctx.fillRect(x, y, w, h);

      if (this.deliveryPopupText) {
        ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(120, 255, 192, ${alpha})`;
        ctx.fillText(this.deliveryPopupText, x + w / 2, y - 14 - progress * 24);
      }
    }

    ctx.restore();
  }
}

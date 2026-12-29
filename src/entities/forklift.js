import { Entity } from './entity.js';

/**
 * Reusable moving industrial forklift obstacle for Level 2.
 * Patrols horizontally along the dock apron with rotating wheels,
 * a flashing amber warning beacon, mast, and steel forks.
 */
export class Forklift extends Entity {
  constructor({
    id = 'forklift-1',
    x = 560,
    y = 586,
    minX = 430,
    maxX = 820,
    speed = 78,
    facing = 1,
  } = {}) {
    super({ id, x, y, width: 46, height: 32 });
    this.minX = minX;
    this.maxX = maxX;
    this.speed = speed;
    this.facing = facing >= 0 ? 1 : -1;
    this.wheelRotation = 0;
    this.elapsed = 0;
    this.initialState = { x, facing: this.facing };
  }

  reset() {
    this.x = this.initialState.x;
    this.facing = this.initialState.facing;
    this.wheelRotation = 0;
  }

  getBounds() {
    return {
      left: this.x - 24,
      right: this.x + 24,
      top: this.y - 34,
      bottom: this.y,
      width: 48,
      height: 34,
    };
  }

  update(dt) {
    this.elapsed += dt;
    const dx = this.speed * this.facing * dt;
    this.x += dx;
    this.wheelRotation += dx / 7;

    if (this.x >= this.maxX) {
      this.x = this.maxX;
      this.facing = -1;
    } else if (this.x <= this.minX) {
      this.x = this.minX;
      this.facing = 1;
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    // Ground contact shadow
    ctx.fillStyle = 'rgba(6, 12, 18, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 26, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Steel mast & front forks
    ctx.fillStyle = '#25313d';
    ctx.fillRect(14, -36, 4, 30);
    ctx.fillStyle = '#7f93a6';
    ctx.fillRect(18, -8, 16, 3);

    // Counterweight chassis body (industrial safety orange)
    ctx.fillStyle = '#e06d26';
    ctx.fillRect(-20, -20, 34, 14);
    ctx.fillStyle = '#202b36';
    ctx.fillRect(-20, -14, 10, 8);

    // Overhead operator roll cage
    ctx.strokeStyle = '#1b242e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.lineTo(-10, -34);
    ctx.lineTo(10, -34);
    ctx.lineTo(12, -20);
    ctx.stroke();

    // Flashing amber warning beacon
    const pulse = 0.45 + 0.55 * Math.sin(this.elapsed * 9);
    ctx.fillStyle = `rgba(255, 204, 72, ${0.45 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -38, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pulse > 0.5 ? '#ffd45e' : '#a86e18';
    ctx.fillRect(-3, -39, 6, 4);

    // Wheels
    for (const wx of [-12, 8]) {
      ctx.save();
      ctx.translate(wx, -6);
      ctx.rotate(this.wheelRotation);
      ctx.fillStyle = '#151c22';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#df9a26';
      ctx.fillRect(-1.2, -4.5, 2.4, 9);
      ctx.restore();
    }

    ctx.restore();
  }
}

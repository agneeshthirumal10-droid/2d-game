/**
 * Base Entity class for all future simulation objects (vehicles, cranes, cargo, props).
 * No gameplay physics are implemented in the foundation phase.
 */
export class Entity {
  constructor({ id = '', x = 0, y = 0, width = 0, height = 0 } = {}) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.vx = 0;
    this.vy = 0;
    this.rotation = 0;
    this.active = true;
  }

  /**
   * Override in subclasses to update entity state.
   * @param {number} dt - Clamped delta time in seconds.
   */
  update(dt) {
    void dt;
  }

  /**
   * Override in subclasses to draw the entity.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    void ctx;
  }
}

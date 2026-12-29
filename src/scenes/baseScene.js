/**
 * Base class for game scenes.
 * Subclasses override lifecycle hooks to implement menus, loading, or gameplay.
 */
export class BaseScene {
  /**
   * @param {import('../core/game.js').Game} game
   */
  constructor(game) {
    this.game = game;
  }

  /** Called when the scene becomes active. */
  enter() {}

  /** Called before another scene replaces this one. */
  exit() {}

  /**
   * Called once per animation frame with clamped delta time (seconds).
   * @param {number} dt
   */
  update(dt) {
    void dt;
  }

  /**
   * Called once per animation frame after update.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    void ctx;
  }

  /**
   * Called when the game viewport is resized.
   * @param {number} width - Logical canvas width.
   * @param {number} height - Logical canvas height.
   */
  onResize(width, height) {
    void width;
    void height;
  }
}

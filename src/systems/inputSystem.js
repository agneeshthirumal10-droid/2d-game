/**
 * Keyboard and pointer input manager.
 * - Tracks held keys and single-frame `justPressed` events (ignores key repeat)
 * - Prevents default browser scrolling for gameplay navigation keys
 */
const PREVENT_DEFAULT_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
]);

export class InputSystem {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.pointer = { x: 0, y: 0, isDown: false };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
  }

  /**
   * Check whether a key code (e.g. 'ArrowLeft', 'KeyA', 'ShiftLeft') is currently held.
   * @param {string} code
   */
  isKeyDown(code) {
    return this.keys.has(code);
  }

  /**
   * Check whether a key code was pressed during the current frame (edge-triggered).
   * @param {string} code
   */
  wasKeyJustPressed(code) {
    return this.justPressed.has(code);
  }

  /**
   * Convenience check for either Shift key.
   */
  isShiftDown() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  /**
   * Clear single-frame edge-triggered input state at the end of the update step.
   */
  endFrame() {
    this.justPressed.clear();
  }

  _handleKeyDown(event) {
    if (PREVENT_DEFAULT_CODES.has(event.code)) {
      event.preventDefault();
    }

    if (!event.repeat && !this.keys.has(event.code)) {
      this.justPressed.add(event.code);
    }

    this.keys.add(event.code);
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  _handlePointerMove(event) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    this.pointer.x = (event.clientX - rect.left) / rect.width;
    this.pointer.y = (event.clientY - rect.top) / rect.height;
  }

  _handlePointerDown() {
    this.pointer.isDown = true;
  }

  _handlePointerUp() {
    this.pointer.isDown = false;
  }

  _handleBlur() {
    this.keys.clear();
    this.justPressed.clear();
    this.pointer.isDown = false;
  }
}

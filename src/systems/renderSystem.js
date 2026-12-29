import { GAME_CONFIG } from '../core/config.js';

/**
 * Handles responsive desktop canvas sizing, DPR scaling, and coordinate clearing.
 */
export class RenderSystem {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} container
   */
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d');

    this.logicalWidth = GAME_CONFIG.LOGICAL_WIDTH;
    this.logicalHeight = GAME_CONFIG.LOGICAL_HEIGHT;
    this.scale = 1;
    this.dpr = 1;
  }

  /**
   * Fit the canvas to the available desktop container while maintaining 16:9 aspect ratio.
   */
  resize() {
    const bounds = this.container.getBoundingClientRect();
    const availableWidth = Math.max(320, bounds.width);
    const availableHeight = Math.max(180, bounds.height);
    const targetAspect = this.logicalWidth / this.logicalHeight;

    let cssWidth = availableWidth;
    let cssHeight = cssWidth / targetAspect;

    if (cssHeight > availableHeight) {
      cssHeight = availableHeight;
      cssWidth = cssHeight * targetAspect;
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${Math.floor(cssWidth)}px`;
    this.canvas.style.height = `${Math.floor(cssHeight)}px`;
    this.canvas.width = Math.round(cssWidth * this.dpr);
    this.canvas.height = Math.round(cssHeight * this.dpr);

    this.scale = this.canvas.width / this.logicalWidth;
  }

  /**
   * Prepare the transform and clear the logical frame buffer.
   */
  beginFrame() {
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
  }
}

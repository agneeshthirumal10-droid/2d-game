import { GAME_CONFIG } from './config.js';
import { SceneManager } from './sceneManager.js';
import { RenderSystem } from '../systems/renderSystem.js';
import { InputSystem } from '../systems/inputSystem.js';
import { BootScene } from '../scenes/bootScene.js';
import { logger } from '../utils/logger.js';
import { clamp } from '../utils/math.js';

/**
 * Core Game engine controller.
 * Owns the HTML5 canvas, requestAnimationFrame loop, delta-time calculation,
 * systems, and active scene manager.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} viewport
   */
  constructor(canvas, viewport) {
    this.canvas = canvas;
    this.viewport = viewport;

    this.renderSystem = new RenderSystem(canvas, viewport);
    this.inputSystem = new InputSystem(canvas);
    this.sceneManager = new SceneManager();

    this.running = false;
    this.rafId = null;
    this.lastTimestamp = 0;

    // Live timing telemetry
    this.metrics = {
      fps: 0,
      dtMs: 0,
      elapsed: 0,
      frameCount: 0,
      logicalWidth: GAME_CONFIG.LOGICAL_WIDTH,
      logicalHeight: GAME_CONFIG.LOGICAL_HEIGHT,
    };

    this._fpsAccumulator = 0;
    this._fpsFrames = 0;

    this._boundLoop = this._loop.bind(this);
    this._boundResize = this._handleResize.bind(this);
  }

  /**
   * Initialize canvas sizing, input listeners, and initial scenes.
   */
  init() {
    this.renderSystem.resize();
    this.inputSystem.attach();
    window.addEventListener('resize', this._boundResize);

    // Register initial scene(s)
    this.sceneManager.register('boot', new BootScene(this));
    this.sceneManager.switchTo('boot');

    logger.info(`${GAME_CONFIG.TITLE} v${GAME_CONFIG.VERSION} initialized.`);
  }

  /**
   * Start the requestAnimationFrame loop.
   */
  start() {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = 0;
    this.rafId = window.requestAnimationFrame(this._boundLoop);
    logger.info('Game loop started.');
  }

  /**
   * Stop the game loop and detach listeners cleanly.
   */
  stop() {
    if (!this.running) return;
    this.running = false;

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.inputSystem.detach();
    window.removeEventListener('resize', this._boundResize);
    logger.info('Game loop stopped.');
  }

  /**
   * Main animation frame callback with clamped delta-time handling.
   * @param {number} timestamp - High-resolution timestamp in ms from rAF.
   */
  _loop(timestamp) {
    if (!this.running) return;

    if (this.lastTimestamp === 0) {
      this.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    // Clamp delta-time to guard against tab switches and frame spikes
    const dt = clamp(rawDt, 0, GAME_CONFIG.MAX_DELTA_TIME);

    this._updateMetrics(dt, rawDt);
    this._update(dt);
    this._render();

    this.rafId = window.requestAnimationFrame(this._boundLoop);
  }

  _updateMetrics(dt, rawDt) {
    this.metrics.dtMs = dt * 1000;
    this.metrics.elapsed += dt;
    this.metrics.frameCount += 1;

    this._fpsAccumulator += rawDt;
    this._fpsFrames += 1;

    if (this._fpsAccumulator >= 0.5) {
      this.metrics.fps = Math.round(this._fpsFrames / this._fpsAccumulator);
      this._fpsAccumulator = 0;
      this._fpsFrames = 0;
    }
  }

  _update(dt) {
    this.sceneManager.update(dt);
  }

  _render() {
    this.renderSystem.beginFrame();
    this.sceneManager.render(this.renderSystem.ctx);
  }

  _handleResize() {
    this.renderSystem.resize();
    this.sceneManager.onResize(
      this.renderSystem.logicalWidth,
      this.renderSystem.logicalHeight
    );
  }
}

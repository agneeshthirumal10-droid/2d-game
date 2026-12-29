import { logger } from '../utils/logger.js';

/**
 * Manages active scene lifecycle, transitions, and frame delegation.
 */
export class SceneManager {
  constructor() {
    this.currentScene = null;
    this.scenes = new Map();
  }

  /**
   * Register a scene instance under a unique key.
   * @param {string} name
   * @param {import('../scenes/baseScene.js').BaseScene} scene
   */
  register(name, scene) {
    this.scenes.set(name, scene);
  }

  /**
   * Switch to a registered scene by name.
   * @param {string} name
   */
  switchTo(name) {
    const nextScene = this.scenes.get(name);
    if (!nextScene) {
      logger.error(`Scene "${name}" is not registered.`);
      return;
    }

    if (this.currentScene && typeof this.currentScene.exit === 'function') {
      this.currentScene.exit();
    }

    this.currentScene = nextScene;

    if (typeof this.currentScene.enter === 'function') {
      this.currentScene.enter();
    }

    logger.info(`Active scene -> ${name}`);
  }

  update(dt) {
    if (this.currentScene) {
      this.currentScene.update(dt);
    }
  }

  render(ctx) {
    if (this.currentScene) {
      this.currentScene.render(ctx);
    }
  }

  onResize(width, height) {
    if (this.currentScene && typeof this.currentScene.onResize === 'function') {
      this.currentScene.onResize(width, height);
    }
  }
}

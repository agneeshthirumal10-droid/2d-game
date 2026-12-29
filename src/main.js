import { Game } from './core/game.js';
import { logger } from './utils/logger.js';

/**
 * Main JavaScript entry point for HARBOUR CRANE (G0775).
 */
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const viewport = document.getElementById('game-viewport');

  if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
    logger.error('Failed to find #game-canvas element.');
    return;
  }

  if (!viewport) {
    logger.error('Failed to find #game-viewport container.');
    return;
  }

  const game = new Game(canvas, viewport);
  game.init();
  game.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}

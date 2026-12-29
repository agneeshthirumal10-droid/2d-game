/**
 * Lightweight structured logger prefixed for HARBOUR CRANE (G0775).
 */
const PREFIX = '[HARBOUR CRANE]';

export const logger = {
  info(message, ...args) {
    console.info(`${PREFIX} ${message}`, ...args);
  },

  warn(message, ...args) {
    console.warn(`${PREFIX} ${message}`, ...args);
  },

  error(message, ...args) {
    console.error(`${PREFIX} ${message}`, ...args);
  },
};

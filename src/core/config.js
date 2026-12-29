/**
 * Central configuration for HARBOUR CRANE (G0775).
 * Holds logical viewport dimensions, timing limits, and base theme colors.
 */
export const GAME_CONFIG = Object.freeze({
  TITLE: 'HARBOUR CRANE (G0775)',
  SUBTITLE: '2D Vehicle Simulation Game — Collision Detection System',
  VERSION: '1.1.0',

  // Logical canvas resolution (16:9 desktop baseline)
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,

  // Timing & delta-time safety
  MAX_DELTA_TIME: 0.05, // Clamp dt to 50ms (20 FPS floor) to avoid simulation spikes
  TARGET_FPS: 60,

  // Debug & foundation HUD flags
  SHOW_DEBUG_HUD: true,

  // Maritime industrial palette
  COLORS: Object.freeze({
    skyTop: '#0d1b2a',
    skyBottom: '#1b3650',
    water: '#102a43',
    waterHighlight: 'rgba(120, 185, 228, 0.14)',
    dock: '#1f2933',
    dockEdge: '#f5b041',
    gridLine: 'rgba(148, 179, 206, 0.08)',
    gridAccent: 'rgba(148, 179, 206, 0.18)',
    textPrimary: '#e6eef6',
    textSecondary: '#9fb3c8',
    accent: '#f5b041',
    statusOk: '#3ecf8e',
    hudBg: 'rgba(9, 19, 29, 0.72)',
    hudBorder: 'rgba(148, 179, 206, 0.25)',
  }),
});

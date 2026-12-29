/**
 * Procedural offscreen texture generators for ground concrete grain and asphalt speckle.
 * Cached once at initialization for consistent 60 FPS rendering.
 */
export function createConcretePattern(ctx) {
  const tile = document.createElement('canvas');
  tile.width = 160;
  tile.height = 160;
  const tctx = tile.getContext('2d');

  // Base concrete tone
  tctx.fillStyle = '#2c3640';
  tctx.fillRect(0, 0, tile.width, tile.height);

  // Subtle deterministic speckle (pseudo-random LCG for consistent visual style)
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * tile.width;
    const y = rand() * tile.height;
    const size = rand() < 0.85 ? 1.5 : 2.5;
    const light = rand() > 0.5;
    tctx.fillStyle = light
      ? `rgba(180, 196, 212, ${0.03 + rand() * 0.05})`
      : `rgba(12, 18, 24, ${0.06 + rand() * 0.09})`;
    tctx.fillRect(x, y, size, size);
  }

  // Faint aggregate patches
  for (let i = 0; i < 18; i++) {
    const x = rand() * tile.width;
    const y = rand() * tile.height;
    const r = 6 + rand() * 14;
    tctx.fillStyle =
      rand() > 0.5
        ? 'rgba(200, 214, 228, 0.022)'
        : 'rgba(10, 16, 22, 0.035)';
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  }

  return ctx.createPattern(tile, 'repeat');
}

/**
 * Generates a faint diagonal hazard stripe pattern for safety zones and barriers.
 */
export function createHazardPattern(ctx, colorA = '#f5b041', colorB = '#1a2026', size = 20) {
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');

  tctx.fillStyle = colorB;
  tctx.fillRect(0, 0, size, size);

  tctx.strokeStyle = colorA;
  tctx.lineWidth = size * 0.45;
  tctx.beginPath();
  tctx.moveTo(-size * 0.5, size * 0.5);
  tctx.lineTo(size * 0.5, -size * 0.5);
  tctx.moveTo(0, size);
  tctx.lineTo(size, 0);
  tctx.moveTo(size * 0.5, size * 1.5);
  tctx.lineTo(size * 1.5, size * 0.5);
  tctx.stroke();

  return ctx.createPattern(tile, 'repeat');
}

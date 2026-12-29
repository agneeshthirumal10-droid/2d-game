/**
 * Renders background cargo ships moored in the harbour basin,
 * complete with container stacks, bridge superstructure, reflections,
 * radar mast, and animated smokestack exhaust puffs.
 */
export class HarbourShips {
  constructor() {
    this.smokePuffs = [];
    this.spawnTimer = 0;

    // Seed initial smoke trail so the first frame already feels alive
    for (let i = 0; i < 7; i++) {
      this.smokePuffs.push({
        x: 912 + i * 18,
        y: 205 - i * 8,
        radius: 6 + i * 3.2,
        alpha: 0.24 - i * 0.03,
        vx: 14 + i * 2.2,
        vy: -10,
      });
    }
  }

  update(dt) {
    this.spawnTimer += dt;
    if (this.spawnTimer >= 0.65) {
      this.spawnTimer = 0;
      this.smokePuffs.push({
        x: 906,
        y: 204,
        radius: 5.5,
        alpha: 0.26,
        vx: 15 + Math.random() * 6,
        vy: -9 - Math.random() * 4,
      });
    }

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const puff = this.smokePuffs[i];
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.radius += 7.5 * dt;
      puff.alpha -= 0.036 * dt;

      if (puff.alpha <= 0.005) {
        this.smokePuffs.splice(i, 1);
      }
    }
  }

  render(ctx, elapsed) {
    this._drawDistantShip(ctx, elapsed);
    this._drawPrimaryCargoShip(ctx, elapsed);
  }

  _drawDistantShip(ctx, elapsed) {
    const bob = Math.sin(elapsed * 0.7 + 1.4) * 1.4;
    const x = 148;
    const y = 312 + bob;

    ctx.save();
    ctx.globalAlpha = 0.58;

    // Distant hull silhouette in atmospheric haze
    ctx.fillStyle = '#1b3146';
    ctx.beginPath();
    ctx.moveTo(x, y + 18);
    ctx.lineTo(x + 178, y + 18);
    ctx.lineTo(x + 194, y + 4);
    ctx.lineTo(x + 160, y + 4);
    ctx.lineTo(x + 150, y + 10);
    ctx.lineTo(x + 12, y + 10);
    ctx.lineTo(x - 6, y + 18);
    ctx.closePath();
    ctx.fill();

    // Waterline strip
    ctx.fillStyle = '#4e272a';
    ctx.fillRect(x, y + 15, 178, 3);

    // Distant stacked boxes
    const boxes = [
      { ox: 28, oy: -4, w: 30, h: 14, c: '#3d5a73' },
      { ox: 60, oy: -8, w: 28, h: 18, c: '#5c4b47' },
      { ox: 90, oy: -2, w: 32, h: 12, c: '#3a5f58' },
    ];
    for (const b of boxes) {
      ctx.fillStyle = b.c;
      ctx.fillRect(x + b.ox, y + b.oy, b.w, b.h);
    }

    // Small bridge tower
    ctx.fillStyle = '#2d455c';
    ctx.fillRect(x + 132, y - 22, 26, 32);
    ctx.fillStyle = 'rgba(255, 214, 138, 0.45)';
    ctx.fillRect(x + 136, y - 16, 18, 4);

    // Mast light
    ctx.fillStyle = 'rgba(255, 224, 170, 0.8)';
    ctx.beginPath();
    ctx.arc(x + 145, y - 34, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawPrimaryCargoShip(ctx, elapsed) {
    const bob = Math.sin(elapsed * 0.85) * 1.9;
    const baseY = 398 + bob;
    const bowX = 330;
    const sternX = 968;

    ctx.save();

    // Smoke puffs drifting behind funnel
    for (const puff of this.smokePuffs) {
      const grad = ctx.createRadialGradient(puff.x, puff.y, 1, puff.x, puff.y, puff.radius);
      grad.addColorStop(0, `rgba(182, 196, 210, ${puff.alpha})`);
      grad.addColorStop(1, 'rgba(182, 196, 210, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft water reflection beneath the hull
    ctx.save();
    ctx.globalAlpha = 0.28;
    const reflGrad = ctx.createLinearGradient(0, baseY, 0, baseY + 34);
    reflGrad.addColorStop(0, '#091521');
    reflGrad.addColorStop(1, 'rgba(9, 21, 33, 0)');
    ctx.fillStyle = reflGrad;
    ctx.fillRect(bowX + 12, baseY, sternX - bowX - 24, 34);
    ctx.restore();

    // Container stacks on deck (back layer slightly darker)
    const deckY = baseY - 46;
    this._drawShipContainerStack(ctx, 412, deckY, 62, 22, 3, ['#2c5d87', '#9c4334', '#2e6f5e']);
    this._drawShipContainerStack(ctx, 478, deckY, 62, 22, 2, ['#c47f2a', '#2c5d87']);
    this._drawShipContainerStack(ctx, 544, deckY, 62, 22, 3, ['#7f3b32', '#3c6e71', '#b56e28']);
    this._drawShipContainerStack(ctx, 610, deckY, 62, 22, 2, ['#2b4c6f', '#8d4b3a']);
    this._drawShipContainerStack(ctx, 676, deckY, 62, 22, 3, ['#366b59', '#b56e28', '#2c5d87']);
    this._drawShipContainerStack(ctx, 742, deckY, 62, 22, 2, ['#9c4334', '#3d5a80']);

    // Bridge superstructure / accommodation block
    const bridgeX = 824;
    const bridgeW = 104;
    ctx.fillStyle = '#c8d4df';
    ctx.fillRect(bridgeX, deckY - 82, bridgeW, 82);
    // Shaded side panel
    ctx.fillStyle = '#9aaaba';
    ctx.fillRect(bridgeX + bridgeW - 22, deckY - 82, 22, 82);
    // Upper wheelhouse overhang
    ctx.fillStyle = '#d7e1ea';
    ctx.fillRect(bridgeX - 10, deckY - 98, bridgeW + 18, 18);
    ctx.fillStyle = '#8d9fb0';
    ctx.fillRect(bridgeX - 10, deckY - 80, bridgeW + 18, 4);

    // Bridge & cabin windows (warm dusk glow)
    ctx.fillStyle = '#1b2c3d';
    ctx.fillRect(bridgeX - 6, deckY - 93, bridgeW + 10, 9);
    for (let wx = bridgeX - 2; wx < bridgeX + bridgeW - 4; wx += 14) {
      ctx.fillStyle = 'rgba(255, 212, 128, 0.85)';
      ctx.fillRect(wx, deckY - 91, 9, 5);
    }

    // Lower deck portholes/windows
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const lit = (row + col * 2) % 3 !== 0;
        ctx.fillStyle = lit ? 'rgba(255, 206, 120, 0.7)' : '#324659';
        ctx.fillRect(bridgeX + 10 + col * 16, deckY - 68 + row * 15, 8, 6);
      }
    }

    // Funnel / smokestack behind wheelhouse
    ctx.fillStyle = '#b6442c';
    ctx.beginPath();
    ctx.moveTo(bridgeX + 66, deckY - 98);
    ctx.lineTo(bridgeX + 94, deckY - 98);
    ctx.lineTo(bridgeX + 98, deckY - 146 + (bob * 0.2));
    ctx.lineTo(bridgeX + 74, deckY - 146 + (bob * 0.2));
    ctx.closePath();
    ctx.fill();
    // Funnel dark band & rim
    ctx.fillStyle = '#1d2731';
    ctx.fillRect(bridgeX + 73, deckY - 146 + (bob * 0.2), 25, 11);
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(bridgeX + 71, deckY - 122 + (bob * 0.2), 25, 5);

    // Radar mast & navigation light
    const mastX = bridgeX + 26;
    ctx.strokeStyle = '#6d8194';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mastX, deckY - 98);
    ctx.lineTo(mastX, deckY - 152);
    ctx.moveTo(mastX - 16, deckY - 134);
    ctx.lineTo(mastX + 16, deckY - 134);
    ctx.moveTo(mastX - 10, deckY - 120);
    ctx.lineTo(mastX + 10, deckY - 120);
    ctx.stroke();

    // Blinking mast beacon
    const beaconOn = Math.sin(elapsed * 3.5) > 0.25;
    if (beaconOn) {
      const bGrad = ctx.createRadialGradient(mastX, deckY - 153, 1, mastX, deckY - 153, 12);
      bGrad.addColorStop(0, 'rgba(255, 92, 72, 0.95)');
      bGrad.addColorStop(1, 'rgba(255, 92, 72, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(mastX, deckY - 153, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = beaconOn ? '#ff6b57' : '#6c2b24';
    ctx.beginPath();
    ctx.arc(mastX, deckY - 153, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Main ship hull
    ctx.fillStyle = '#182430';
    ctx.beginPath();
    ctx.moveTo(bowX + 18, baseY);
    ctx.lineTo(sternX, baseY);
    ctx.lineTo(sternX + 10, deckY + 2);
    ctx.lineTo(sternX - 18, deckY);
    ctx.lineTo(bowX + 68, deckY);
    ctx.lineTo(bowX + 44, deckY - 10);
    ctx.lineTo(bowX - 12, deckY - 12);
    ctx.lineTo(bowX + 4, baseY - 22);
    ctx.closePath();
    ctx.fill();

    // Subtle upper hull highlight
    ctx.fillStyle = '#253647';
    ctx.fillRect(bowX + 58, deckY, sternX - bowX - 76, 12);

    // Red anti-fouling boot-top waterline stripe
    ctx.fillStyle = '#7e2f2a';
    ctx.beginPath();
    ctx.moveTo(bowX + 12, baseY - 12);
    ctx.lineTo(sternX + 3, baseY - 12);
    ctx.lineTo(sternX, baseY);
    ctx.lineTo(bowX + 18, baseY);
    ctx.closePath();
    ctx.fill();

    // White hull stripe & vessel name
    ctx.fillStyle = 'rgba(230, 238, 246, 0.72)';
    ctx.fillRect(bowX + 68, deckY + 14, sternX - bowX - 88, 1.5);
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(230, 238, 246, 0.85)';
    ctx.textAlign = 'left';
    ctx.fillText('MV HARBOUR STAR', bowX + 76, deckY + 28);

    // Plimsoll/draft marks near bow
    ctx.fillStyle = 'rgba(230, 238, 246, 0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(bowX + 26, baseY - 16 - i * 6, 8, 1.5);
    }

    // Subtle white foam waterline hugging the hull
    ctx.strokeStyle = 'rgba(205, 232, 248, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bowX + 12, baseY + 1);
    for (let x = bowX + 12; x <= sternX + 4; x += 26) {
      const wave = Math.sin(elapsed * 2.2 + x * 0.04) * 1.4;
      ctx.lineTo(x, baseY + 1 + wave);
    }
    ctx.stroke();

    ctx.restore();
  }

  _drawShipContainerStack(ctx, x, deckY, w, h, tiers, colors) {
    for (let t = 0; t < tiers; t++) {
      const cy = deckY - (t + 1) * h;
      ctx.fillStyle = colors[t % colors.length];
      ctx.fillRect(x, cy, w, h - 1);

      // Subtle vertical corrugation ribs
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      for (let rx = x + 6; rx < x + w - 4; rx += 7) {
        ctx.fillRect(rx, cy + 2, 2, h - 5);
      }

      // Top highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(x, cy, w, 2);
    }
  }
}

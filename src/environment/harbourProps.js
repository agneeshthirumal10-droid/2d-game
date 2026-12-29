/**
 * Renders foreground and midground dockside details:
 * - Rubber quay fenders, mooring bollards, and mooring lines to the ship
 * - Shipping container stacks with corrugation, corner castings & stencils
 * - Safety barriers & traffic cones
 * - Harbour warning signs (BERTH 04, CAUTION CRANE OPS, 15 KM/H)
 * - Painted deck markings, crane rails & loading zone
 * - Industrial floodlight masts & volumetric lighting cones
 * - Wooden pallets, stacked tires, and coiled cable reel
 */
export class HarbourProps {
  constructor() {
    this.lightMastXs = [278, 640, 976];
  }

  renderQuayEdgeDetails(ctx, elapsed, hazardPattern) {
    const bob = Math.sin(elapsed * 0.85) * 1.9;
    const shipBaseY = 398 + bob;

    // Mooring lines stretching from ship hull to dock bollards
    ctx.save();
    ctx.strokeStyle = 'rgba(204, 190, 165, 0.55)';
    ctx.lineWidth = 1.6;
    const lines = [
      { sx: 368, sy: shipBaseY - 40, dx: 316, dy: 470 },
      { sx: 405, sy: shipBaseY - 38, dx: 392, dy: 470 },
      { sx: 882, sy: shipBaseY - 38, dx: 856, dy: 470 },
      { sx: 928, sy: shipBaseY - 42, dx: 938, dy: 470 },
    ];
    for (const l of lines) {
      ctx.beginPath();
      ctx.moveTo(l.sx, l.sy);
      ctx.quadraticCurveTo((l.sx + l.dx) / 2, Math.max(l.sy, l.dy) + 12, l.dx, l.dy);
      ctx.stroke();
    }
    ctx.restore();

    // Vertical quay wall black rubber fenders & chain mounts
    for (let x = 304; x <= 1040; x += 92) {
      ctx.fillStyle = '#12181f';
      ctx.fillRect(x, 456, 18, 22);
      ctx.fillStyle = '#25313d';
      ctx.fillRect(x + 2, 458, 4, 18);
      // Tire bumper ring detail
      ctx.strokeStyle = '#1c242c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 9, 467, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Quay yellow/black hazard coping strip
    if (hazardPattern) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = hazardPattern;
      ctx.fillRect(0, 476, 1280, 6);
      ctx.restore();
    } else {
      ctx.fillStyle = '#f5b041';
      ctx.fillRect(0, 476, 1280, 5);
    }

    // Heavy cast-iron mooring bollards along the quay apron edge
    const bollardXs = [316, 392, 512, 640, 768, 856, 938];
    for (const bx of bollardXs) {
      this._drawBollard(ctx, bx, 484);
    }
  }

  renderDeckMarkingsAndRails(ctx, hazardPattern) {
    ctx.save();

    // Faint truck tire wear paths along the main drive lane
    ctx.fillStyle = 'rgba(14, 20, 26, 0.22)';
    ctx.fillRect(0, 608, 1280, 12);
    ctx.fillRect(0, 650, 1280, 12);

    // Subtle concrete expansion joints
    ctx.strokeStyle = 'rgba(12, 18, 24, 0.34)';
    ctx.lineWidth = 1.5;
    for (let x = 80; x < 1280; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 482);
      ctx.lineTo(x, 720);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 584);
    ctx.lineTo(1280, 584);
    ctx.stroke();

    // Subtle oil stain & puddle sheen near operational lane
    const stain = ctx.createRadialGradient(540, 636, 6, 540, 636, 58);
    stain.addColorStop(0, 'rgba(10, 14, 18, 0.28)');
    stain.addColorStop(1, 'rgba(10, 14, 18, 0)');
    ctx.fillStyle = stain;
    ctx.beginPath();
    ctx.ellipse(540, 636, 58, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Puddle reflection catching warm floodlight glow
    const puddle = ctx.createRadialGradient(652, 570, 4, 652, 570, 46);
    puddle.addColorStop(0, 'rgba(255, 208, 130, 0.14)');
    puddle.addColorStop(0.55, 'rgba(110, 165, 210, 0.11)');
    puddle.addColorStop(1, 'rgba(110, 165, 210, 0)');
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.ellipse(652, 570, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Embedded steel gantry crane rails running horizontally
    const railYs = [516, 550];
    for (const ry of railYs) {
      // Concrete rail sleeper bed
      ctx.fillStyle = '#202932';
      ctx.fillRect(264, ry - 4, 728, 9);
      // Steel rail top glint
      ctx.fillStyle = '#7b8fa3';
      ctx.fillRect(264, ry - 1.5, 728, 3);
      ctx.fillStyle = '#c0d1e2';
      ctx.fillRect(264, ry - 1.5, 728, 1);
    }

    // Yellow dashed truck drive lane markings
    ctx.strokeStyle = 'rgba(245, 176, 65, 0.65)';
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 22]);
    ctx.beginPath();
    ctx.moveTo(0, 632);
    ctx.lineTo(1280, 632);
    ctx.stroke();
    ctx.setLineDash([]);

    // Solid white lane edge borders
    ctx.fillStyle = 'rgba(220, 232, 242, 0.42)';
    ctx.fillRect(0, 594, 1280, 2.5);
    ctx.fillRect(0, 676, 1280, 2.5);

    // Directional lane arrows painted on apron
    this._drawLaneArrow(ctx, 415, 632, 1);
    this._drawLaneArrow(ctx, 842, 632, 1);

    // Designated Crane Drop / Loading Zone (central clear play area)
    const dzX = 530;
    const dzY = 598;
    const dzW = 220;
    const dzH = 74;
    if (hazardPattern) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = hazardPattern;
      ctx.fillRect(dzX, dzY, dzW, dzH);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(245, 176, 65, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(dzX, dzY, dzW, dzH);

    // Stenciled label inside drop zone
    ctx.fillStyle = 'rgba(245, 176, 65, 0.82)';
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOADING ZONE  •  G0775', dzX + dzW / 2, dzY + 41);

    ctx.restore();
  }

  renderYardStructures(ctx) {
    ctx.save();

    // Right-side shipping container stacking yard (leaves central apron open for gameplay)
    const stackBaseY = 562;
    this._drawContainer(ctx, 992, stackBaseY - 48, 124, 48, '#265c85', 'HC-0412');
    this._drawContainer(ctx, 992, stackBaseY - 96, 124, 48, '#9e3e2f', 'G0775-A');
    this._drawContainer(ctx, 1122, stackBaseY - 48, 124, 48, '#2d6a56', 'MR-8821');
    this._drawContainer(ctx, 1122, stackBaseY - 96, 124, 48, '#c27b26', 'HC-1094');
    this._drawContainer(ctx, 1054, stackBaseY - 144, 124, 48, '#46586b', 'PORT-09');

    // Single background container near left warehouse bay
    this._drawContainer(ctx, 26, 566, 118, 44, '#9b4333', 'B-0204');

    // Small props: pallets, cable reel, stacked tires
    this._drawWoodenPallet(ctx, 162, 578);
    this._drawWoodenPallet(ctx, 164, 570);
    this._drawCableReel(ctx, 954, 548);
    this._drawTireStack(ctx, 232, 548);

    // Safety guardrails separating hazard zones from vehicle lane
    this._drawSafetyBarrier(ctx, 26, 682, 198);
    this._drawSafetyBarrier(ctx, 1018, 682, 236);
    this._drawPortableBarricade(ctx, 326, 560);
    this._drawPortableBarricade(ctx, 896, 560);

    // Traffic cones around crane zone corners
    this._drawTrafficCone(ctx, 514, 598);
    this._drawTrafficCone(ctx, 766, 598);
    this._drawTrafficCone(ctx, 514, 672);
    this._drawTrafficCone(ctx, 766, 672);
    this._drawTrafficCone(ctx, 982, 568);

    // Harbour warning signs
    this._drawWarningSign(ctx, 294, 558, 'BERTH 04', '#265c85', '#e6eef6');
    this._drawHazardBoard(ctx, 486, 510, 'CAUTION', 'CRANE OPS');
    this._drawSpeedSign(ctx, 926, 682, '15');

    ctx.restore();
  }

  renderIndustrialLighting(ctx, elapsed) {
    ctx.save();

    for (let i = 0; i < this.lightMastXs.length; i++) {
      const mx = this.lightMastXs[i];
      const baseY = 504;
      const topY = 238;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(8, 14, 20, 0.36)';
      ctx.beginPath();
      ctx.ellipse(mx + 6, baseY + 2, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Heavy concrete base plinth
      ctx.fillStyle = '#384654';
      ctx.fillRect(mx - 8, baseY - 14, 16, 14);
      ctx.fillStyle = '#f5b041';
      ctx.fillRect(mx - 8, baseY - 14, 16, 3);

      // Tapered steel mast pole
      ctx.fillStyle = '#53687b';
      ctx.beginPath();
      ctx.moveTo(mx - 4, baseY - 14);
      ctx.lineTo(mx + 4, baseY - 14);
      ctx.lineTo(mx + 2, topY);
      ctx.lineTo(mx - 2, topY);
      ctx.closePath();
      ctx.fill();

      // Subtle light pole highlight
      ctx.fillStyle = 'rgba(200, 220, 240, 0.25)';
      ctx.fillRect(mx - 2, topY, 1.5, baseY - topY - 14);

      // Crossarm fixture rack
      ctx.fillStyle = '#263340';
      ctx.fillRect(mx - 20, topY - 4, 40, 8);

      // Soft volumetric light cone down onto the dock apron
      const flicker = 0.96 + 0.04 * Math.sin(elapsed * 5 + i * 2.1);
      const cone = ctx.createLinearGradient(mx, topY + 6, mx, 610);
      cone.addColorStop(0, `rgba(255, 214, 138, ${0.22 * flicker})`);
      cone.addColorStop(0.55, `rgba(255, 204, 120, ${0.075 * flicker})`);
      cone.addColorStop(1, 'rgba(255, 198, 108, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(mx - 18, topY + 6);
      ctx.lineTo(mx + 18, topY + 6);
      ctx.lineTo(mx + 150, 628);
      ctx.lineTo(mx - 150, 628);
      ctx.closePath();
      ctx.fill();

      // Lamp housings & bright sodium-warm bulbs
      for (const lx of [mx - 12, mx, mx + 12]) {
        const bulbGlow = ctx.createRadialGradient(lx, topY + 5, 1, lx, topY + 5, 16);
        bulbGlow.addColorStop(0, 'rgba(255, 242, 204, 0.95)');
        bulbGlow.addColorStop(0.45, 'rgba(255, 198, 105, 0.45)');
        bulbGlow.addColorStop(1, 'rgba(255, 198, 105, 0)');
        ctx.fillStyle = bulbGlow;
        ctx.beginPath();
        ctx.arc(lx, topY + 5, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff3cf';
        ctx.fillRect(lx - 3, topY + 2, 6, 4);
      }

      // Ground warm light pool
      const pool = ctx.createRadialGradient(mx, 560, 12, mx, 560, 135);
      pool.addColorStop(0, `rgba(255, 206, 124, ${0.14 * flicker})`);
      pool.addColorStop(1, 'rgba(255, 206, 124, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(mx, 560, 135, 36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Red warning beacon on top of outer masts
      if (i !== 1) {
        const on = Math.sin(elapsed * 3.2 + i) > 0.2;
        ctx.fillStyle = on ? '#ff6452' : '#5e241d';
        ctx.beginPath();
        ctx.arc(mx, topY - 9, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawBollard(ctx, x, y) {
    // Contact shadow
    ctx.fillStyle = 'rgba(8, 14, 20, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 2, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base plate
    ctx.fillStyle = '#1b242e';
    ctx.fillRect(x - 7, y - 3, 14, 4);
    // Yellow/iron bollard post
    ctx.fillStyle = '#d99832';
    ctx.fillRect(x - 4, y - 14, 8, 11);
    // Cap flange
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(x - 6, y - 16, 12, 3);
  }

  _drawLaneArrow(ctx, x, y, dir = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = 'rgba(230, 238, 246, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(8, -4);
    ctx.lineTo(8, -11);
    ctx.lineTo(26, 0);
    ctx.lineTo(8, 11);
    ctx.lineTo(8, 4);
    ctx.lineTo(-22, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawContainer(ctx, x, y, w, h, color, code) {
    // Contact shadow
    ctx.fillStyle = 'rgba(8, 14, 20, 0.42)';
    ctx.fillRect(x + 8, y + h - 2, w + 4, 8);

    // Base body
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);

    // Vertical corrugated steel ribs
    for (let rx = x + 8; rx < x + w - 8; rx += 9) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.17)';
      ctx.fillRect(rx, y + 4, 2.5, h - 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(rx + 2.5, y + 4, 1.5, h - 8);
    }

    // Top/bottom steel frame rails
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(x, y + h - 3, w, 3);

    // Corner castings
    ctx.fillStyle = '#1b242e';
    ctx.fillRect(x, y, 5, 5);
    ctx.fillRect(x + w - 5, y, 5, 5);
    ctx.fillRect(x, y + h - 5, 5, 5);
    ctx.fillRect(x + w - 5, y + h - 5, 5, 5);

    // Stenciled container ID
    ctx.fillStyle = 'rgba(240, 246, 252, 0.85)';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(code, x + 10, y + 16);

    // Tiny hazard placard
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(x + w - 18, y + 10, 8, 8);
  }

  _drawSafetyBarrier(ctx, x, y, width) {
    // Contact shadow
    ctx.fillStyle = 'rgba(8, 14, 20, 0.42)';
    ctx.fillRect(x + 4, y + 14, width, 6);

    // Support posts
    for (let px = x + 6; px <= x + width - 6; px += 48) {
      ctx.fillStyle = '#25313d';
      ctx.fillRect(px - 2.5, y - 4, 5, 20);
    }

    // Upper yellow/black striped steel rail
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(x, y, width, 6);
    ctx.fillStyle = '#1a2026';
    for (let sx = x + 8; sx < x + width - 6; sx += 20) {
      ctx.fillRect(sx, y, 9, 6);
    }

    // Lower rail
    ctx.fillStyle = '#485a6c';
    ctx.fillRect(x, y + 9, width, 3);
  }

  _drawPortableBarricade(ctx, x, y) {
    ctx.fillStyle = 'rgba(8, 14, 20, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x + 19, y + 18, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // A-frame legs
    ctx.strokeStyle = '#6c7e90';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 2, y + 17);
    ctx.moveTo(x + 32, y);
    ctx.lineTo(x + 36, y + 17);
    ctx.stroke();

    // Striped board
    ctx.fillStyle = '#e0662e';
    ctx.fillRect(x, y, 38, 9);
    ctx.fillStyle = '#f0f4f8';
    ctx.fillRect(x + 7, y, 6, 9);
    ctx.fillRect(x + 22, y, 6, 9);
  }

  _drawTrafficCone(ctx, x, y) {
    ctx.fillStyle = 'rgba(8, 14, 20, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 1, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base
    ctx.fillStyle = '#1f262d';
    ctx.fillRect(x - 6, y - 2, 12, 3);

    // Orange cone body
    ctx.fillStyle = '#e8682c';
    ctx.beginPath();
    ctx.moveTo(x - 4.5, y - 2);
    ctx.lineTo(x + 4.5, y - 2);
    ctx.lineTo(x + 1.5, y - 16);
    ctx.lineTo(x - 1.5, y - 16);
    ctx.closePath();
    ctx.fill();

    // Reflective white collar
    ctx.fillStyle = '#eef4f8';
    ctx.fillRect(x - 2.8, y - 10.5, 5.6, 3);
  }

  _drawWarningSign(ctx, x, y, text, bg, fg) {
    // Post
    ctx.fillStyle = '#5f7386';
    ctx.fillRect(x - 1.5, y - 42, 3, 42);
    // Shadow
    ctx.fillStyle = 'rgba(8, 14, 20, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 1, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sign plate
    ctx.fillStyle = bg;
    ctx.fillRect(x - 30, y - 62, 60, 22);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 28, y - 60, 56, 18);

    ctx.fillStyle = fg;
    ctx.font = '700 9.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y - 47.5);
  }

  _drawHazardBoard(ctx, x, y, line1, line2) {
    // Twin posts
    ctx.fillStyle = '#55687a';
    ctx.fillRect(x - 20, y - 26, 3, 30);
    ctx.fillRect(x + 17, y - 26, 3, 30);

    // Amber caution panel
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(x - 36, y - 56, 72, 32);
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 34, y - 54, 68, 28);

    ctx.fillStyle = '#182028';
    ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line1, x, y - 42);
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(line2, x, y - 31);
  }

  _drawSpeedSign(ctx, x, y, value) {
    ctx.fillStyle = '#5f7386';
    ctx.fillRect(x - 1.5, y - 36, 3, 36);
    ctx.fillStyle = '#eef4f8';
    ctx.beginPath();
    ctx.arc(x, y - 44, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d14338';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#182028';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y - 43.5);
    ctx.textBaseline = 'alphabetic';
  }

  _drawWoodenPallet(ctx, x, y) {
    ctx.fillStyle = 'rgba(8, 14, 20, 0.32)';
    ctx.fillRect(x + 3, y + 6, 40, 4);
    ctx.fillStyle = '#7e5c3a';
    ctx.fillRect(x, y, 40, 6);
    ctx.fillStyle = '#5b4027';
    ctx.fillRect(x + 2, y + 4, 6, 4);
    ctx.fillRect(x + 17, y + 4, 6, 4);
    ctx.fillRect(x + 32, y + 4, 6, 4);
  }

  _drawCableReel(ctx, x, y) {
    ctx.fillStyle = 'rgba(8, 14, 20, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 12, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6c5238';
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e2730';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4b3826';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawTireStack(ctx, x, y) {
    ctx.fillStyle = 'rgba(8, 14, 20, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 10, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const ty = y + 4 - i * 6;
      ctx.fillStyle = '#1d242c';
      ctx.fillRect(x - 12, ty, 24, 5);
      ctx.fillStyle = '#333e4a';
      ctx.fillRect(x - 10, ty + 1, 20, 1.5);
    }
  }
}

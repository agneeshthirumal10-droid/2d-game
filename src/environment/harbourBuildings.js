/**
 * Renders background industrial port buildings on the left terminal apron:
 * - Harbour Warehouse / Transit Shed (TERMINAL B)
 * - Port Control Tower (G0775) with illuminated cab & blinking aviation beacon
 * - Low dockside electrical substation
 */
export class HarbourBuildings {
  render(ctx, elapsed) {
    ctx.save();
    this._drawWarehouse(ctx);
    this._drawControlTower(ctx, elapsed);
    this._drawSubstation(ctx);
    ctx.restore();
  }

  _drawWarehouse(ctx) {
    const x = 18;
    const baseY = 502;
    const w = 188;
    const h = 118;
    const topY = baseY - h;

    // Grounded contact shadow extending right/down on the concrete apron
    ctx.fillStyle = 'rgba(8, 14, 20, 0.45)';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x + w, baseY);
    ctx.lineTo(x + w + 28, baseY + 18);
    ctx.lineTo(x + 18, baseY + 18);
    ctx.closePath();
    ctx.fill();

    // Main corrugated steel facade
    ctx.fillStyle = '#334250';
    ctx.fillRect(x, topY, w, h);

    // Subtle vertical ribbing
    ctx.fillStyle = 'rgba(12, 18, 24, 0.18)';
    for (let rx = x + 6; rx < x + w; rx += 9) {
      ctx.fillRect(rx, topY, 2, h);
    }

    // Lower concrete plinth band
    ctx.fillStyle = '#25303b';
    ctx.fillRect(x, baseY - 22, w, 22);

    // Amber architectural trim stripe
    ctx.fillStyle = '#d99832';
    ctx.fillRect(x, topY + 26, w, 4);

    // Sloped industrial roof
    ctx.fillStyle = '#202b36';
    ctx.beginPath();
    ctx.moveTo(x - 6, topY + 2);
    ctx.lineTo(x + 24, topY - 18);
    ctx.lineTo(x + w - 16, topY - 18);
    ctx.lineTo(x + w + 6, topY + 2);
    ctx.closePath();
    ctx.fill();

    // Roof edge highlight
    ctx.fillStyle = '#4c6175';
    ctx.fillRect(x - 6, topY, w + 12, 3);

    // Rooftop HVAC vents
    ctx.fillStyle = '#2a3744';
    ctx.fillRect(x + 42, topY - 28, 26, 10);
    ctx.fillRect(x + 114, topY - 26, 20, 8);
    ctx.fillStyle = '#475a6c';
    ctx.fillRect(x + 42, topY - 28, 26, 2);
    ctx.fillRect(x + 114, topY - 26, 20, 2);

    // Painted terminal signage
    ctx.fillStyle = '#e6eef6';
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TERMINAL B  •  G0775', x + 14, topY + 19);

    // High clerestory windows with warm interior light
    for (let i = 0; i < 4; i++) {
      const wx = x + 16 + i * 42;
      const lit = i !== 2;
      ctx.fillStyle = '#1b2630';
      ctx.fillRect(wx, topY + 38, 30, 12);
      ctx.fillStyle = lit ? 'rgba(255, 205, 118, 0.72)' : 'rgba(65, 88, 110, 0.45)';
      ctx.fillRect(wx + 2, topY + 40, 26, 8);
    }

    // Two large numbered loading bay doors
    for (let i = 0; i < 2; i++) {
      const bx = x + 18 + i * 82;
      const by = baseY - 56;
      const bw = 68;
      const bh = 56;

      // Overhead metal awning
      ctx.fillStyle = '#1b252f';
      ctx.fillRect(bx - 4, by - 8, bw + 8, 8);
      ctx.fillStyle = 'rgba(255, 198, 102, 0.14)';
      ctx.beginPath();
      ctx.moveTo(bx - 2, by);
      ctx.lineTo(bx + bw + 2, by);
      ctx.lineTo(bx + bw + 14, baseY);
      ctx.lineTo(bx - 14, baseY);
      ctx.closePath();
      ctx.fill();

      // Shutter door
      ctx.fillStyle = '#202b36';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#3b4d5e';
      ctx.lineWidth = 1;
      for (let sy = by + 6; sy < baseY; sy += 6) {
        ctx.beginPath();
        ctx.moveTo(bx + 2, sy);
        ctx.lineTo(bx + bw - 2, sy);
        ctx.stroke();
      }

      // Yellow safety bollards flanking the bay door
      ctx.fillStyle = '#f5b041';
      ctx.fillRect(bx - 3, baseY - 14, 4, 14);
      ctx.fillRect(bx + bw - 1, baseY - 14, 4, 14);

      // Door number badge
      ctx.fillStyle = '#f5b041';
      ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BAY 0${i + 1}`, bx + bw / 2, by - 11);
    }
  }

  _drawControlTower(ctx, elapsed) {
    const x = 216;
    const baseY = 496;

    // Ground shadow
    ctx.fillStyle = 'rgba(8, 14, 20, 0.42)';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x + 42, baseY);
    ctx.lineTo(x + 62, baseY + 14);
    ctx.lineTo(x + 12, baseY + 14);
    ctx.closePath();
    ctx.fill();

    // Concrete tower shaft
    ctx.fillStyle = '#3c4c5c';
    ctx.fillRect(x + 4, baseY - 156, 34, 156);
    ctx.fillStyle = '#283440';
    ctx.fillRect(x + 28, baseY - 156, 10, 156);

    // Shaft vertical stair windows
    for (let wy = baseY - 134; wy < baseY - 22; wy += 26) {
      ctx.fillStyle = 'rgba(255, 206, 120, 0.52)';
      ctx.fillRect(x + 15, wy, 6, 12);
    }

    // Observation deck catwalk
    ctx.fillStyle = '#1f2b36';
    ctx.fillRect(x - 10, baseY - 160, 62, 6);

    // Control cab (flared trapezoid)
    ctx.fillStyle = '#485b6d';
    ctx.beginPath();
    ctx.moveTo(x - 6, baseY - 160);
    ctx.lineTo(x + 48, baseY - 160);
    ctx.lineTo(x + 54, baseY - 188);
    ctx.lineTo(x - 12, baseY - 188);
    ctx.closePath();
    ctx.fill();

    // Warm illuminated wrap-around cab glass
    ctx.fillStyle = 'rgba(255, 214, 128, 0.88)';
    ctx.beginPath();
    ctx.moveTo(x - 4, baseY - 166);
    ctx.lineTo(x + 46, baseY - 166);
    ctx.lineTo(x + 50, baseY - 183);
    ctx.lineTo(x - 8, baseY - 183);
    ctx.closePath();
    ctx.fill();

    // Window mullions
    ctx.strokeStyle = '#24323f';
    ctx.lineWidth = 2;
    for (let mx = x + 6; mx <= x + 36; mx += 12) {
      ctx.beginPath();
      ctx.moveTo(mx, baseY - 166);
      ctx.lineTo(mx + (mx > x + 20 ? 1 : -1), baseY - 183);
      ctx.stroke();
    }

    // Cab roof cap
    ctx.fillStyle = '#202b36';
    ctx.fillRect(x - 15, baseY - 194, 72, 6);

    // Radar dish + antenna mast
    const mastX = x + 21;
    const mastTop = baseY - 228;
    ctx.strokeStyle = '#6c8093';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mastX, baseY - 194);
    ctx.lineTo(mastX, mastTop);
    ctx.stroke();

    // Rotating radar bar visual
    const barW = 10 + Math.abs(Math.sin(elapsed * 2.1)) * 14;
    ctx.strokeStyle = '#c5d3e0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(mastX - barW / 2, baseY - 210);
    ctx.lineTo(mastX + barW / 2, baseY - 210);
    ctx.stroke();

    // Blinking red aviation beacon
    const on = Math.sin(elapsed * 4.2 + 1.0) > 0.15;
    if (on) {
      const glow = ctx.createRadialGradient(mastX, mastTop, 1, mastX, mastTop, 15);
      glow.addColorStop(0, 'rgba(255, 82, 66, 0.92)');
      glow.addColorStop(1, 'rgba(255, 82, 66, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mastX, mastTop, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = on ? '#ff6452' : '#5e241d';
    ctx.beginPath();
    ctx.arc(mastX, mastTop, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawSubstation(ctx) {
    const x = 1188;
    const baseY = 502;
    const w = 74;
    const h = 58;

    // Ground shadow
    ctx.fillStyle = 'rgba(8, 14, 20, 0.38)';
    ctx.fillRect(x - 10, baseY - 2, w + 16, 12);

    ctx.fillStyle = '#2d3b48';
    ctx.fillRect(x, baseY - h, w, h);
    ctx.fillStyle = '#202b36';
    ctx.fillRect(x - 4, baseY - h - 6, w + 8, 6);

    // High-voltage warning louver door
    ctx.fillStyle = '#1d2730';
    ctx.fillRect(x + 12, baseY - 38, 28, 38);
    ctx.fillStyle = '#f5b041';
    ctx.beginPath();
    ctx.moveTo(x + 26, baseY - 28);
    ctx.lineTo(x + 33, baseY - 17);
    ctx.lineTo(x + 19, baseY - 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111820';
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + 26, baseY - 18.5);
  }
}

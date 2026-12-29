import { GAME_CONFIG } from '../core/config.js';
import { createConcretePattern, createHazardPattern } from './textures.js';
import { HarbourShips } from './harbourShips.js';
import { HarbourBuildings } from './harbourBuildings.js';
import { HarbourProps } from './harbourProps.js';

/**
 * Orchestrates the complete 2D harbour port environment for Phase 2.
 * Uses layered Canvas rendering with procedural offscreen textures and
 * subtle delta-time animations suitable for a professional vehicle simulation.
 */
export class HarbourEnvironment {
  constructor() {
    this.ships = new HarbourShips();
    this.buildings = new HarbourBuildings();
    this.props = new HarbourProps();

    this.concretePattern = null;
    this.hazardPattern = null;
    this.elapsed = 0;

    // Gentle drifting clouds in dusk sky
    this.clouds = [
      { x: 140, y: 74, w: 190, h: 28, speed: 5.5, alpha: 0.16 },
      { x: 520, y: 54, w: 240, h: 32, speed: 4.2, alpha: 0.12 },
      { x: 960, y: 88, w: 210, h: 26, speed: 6.1, alpha: 0.15 },
      { x: 760, y: 122, w: 165, h: 20, speed: 3.4, alpha: 0.11 },
    ];

    // Gliding coastal gulls
    this.gulls = [
      { x: 340, y: 112, speed: 22, phase: 0.0, scale: 0.9 },
      { x: 378, y: 128, speed: 20, phase: 1.4, scale: 0.75 },
      { x: 840, y: 94, speed: 18, phase: 2.8, scale: 0.85 },
    ];
  }

  _ensurePatterns(ctx) {
    if (!this.concretePattern) {
      this.concretePattern = createConcretePattern(ctx);
    }
    if (!this.hazardPattern) {
      this.hazardPattern = createHazardPattern(ctx, '#f5b041', '#1a2026', 20);
    }
  }

  update(dt) {
    this.elapsed += dt;
    this.ships.update(dt);

    const w = GAME_CONFIG.LOGICAL_WIDTH;
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.w > w + 40) {
        cloud.x = -cloud.w - 40;
      }
    }

    for (const gull of this.gulls) {
      gull.x += gull.speed * dt;
      if (gull.x > w + 40) {
        gull.x = -40;
      }
    }
  }

  render(ctx) {
    this._ensurePatterns(ctx);

    const w = GAME_CONFIG.LOGICAL_WIDTH;
    const h = GAME_CONFIG.LOGICAL_HEIGHT;
    const waterTopY = 312;
    const quayEdgeY = 456;

    // 1. Coastal blue-hour / dusk sky
    this._drawSky(ctx, w, waterTopY);

    // 2. Distant port headland & atmospheric crane silhouettes
    this._drawDistantShoreline(ctx, w, waterTopY);

    // 3. Drifting clouds & gliding gulls
    this._drawClouds(ctx);
    this._drawGulls(ctx);

    // 4. Open harbour water behind ships
    this._drawWaterBackground(ctx, w, waterTopY, quayEdgeY);

    // 5. Background distant ship & primary moored cargo ship
    this.ships.render(ctx, this.elapsed);

    // 6. Foreground water shimmer & quay-side foam waves
    this._drawWaterForeground(ctx, w, quayEdgeY);

    // 7. Dockside platform / concrete apron + seawall
    this._drawDockPlatform(ctx, w, h, quayEdgeY);

    // 8. Painted deck markings, crane rails & loading zone
    this.props.renderDeckMarkingsAndRails(ctx, this.hazardPattern);

    // 9. Quay edge bollards, rubber fenders & mooring lines
    this.props.renderQuayEdgeDetails(ctx, this.elapsed, this.hazardPattern);

    // 10. Industrial buildings (warehouse, control tower, substation)
    this.buildings.render(ctx, this.elapsed);

    // 11. Containers, safety barriers, traffic cones, warning signs & props
    this.props.renderYardStructures(ctx);

    // 12. Industrial floodlight masts & warm volumetric light cones
    this.props.renderIndustrialLighting(ctx, this.elapsed);

    // 13. Subtle atmospheric coastal vignette for cinematic polish
    this._drawAtmosphereOverlay(ctx, w, h);
  }

  _drawSky(ctx, w, waterTopY) {
    const sky = ctx.createLinearGradient(0, 0, 0, waterTopY);
    sky.addColorStop(0, '#0d1b2c');
    sky.addColorStop(0.52, '#1d3852');
    sky.addColorStop(0.84, '#36556e');
    sky.addColorStop(1, '#5d636e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, waterTopY);

    // Soft warm dusk glow near the right-center horizon
    const sunGlow = ctx.createRadialGradient(w * 0.62, waterTopY - 8, 12, w * 0.62, waterTopY - 8, 420);
    sunGlow.addColorStop(0, 'rgba(245, 176, 98, 0.34)');
    sunGlow.addColorStop(0.45, 'rgba(218, 134, 88, 0.14)');
    sunGlow.addColorStop(1, 'rgba(218, 134, 88, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, waterTopY);
  }

  _drawDistantShoreline(ctx, w, waterTopY) {
    ctx.save();
    // Low coastal headland & distant port blocks
    ctx.fillStyle = '#1d2f40';
    ctx.beginPath();
    ctx.moveTo(0, waterTopY);
    ctx.lineTo(0, waterTopY - 26);
    ctx.lineTo(90, waterTopY - 34);
    ctx.lineTo(180, waterTopY - 22);
    ctx.lineTo(310, waterTopY - 14);
    ctx.lineTo(420, waterTopY - 24);
    ctx.lineTo(560, waterTopY - 10);
    ctx.lineTo(w, waterTopY - 10);
    ctx.lineTo(w, waterTopY);
    ctx.closePath();
    ctx.fill();

    // Faint distant gantry cranes across the bay for scale and depth
    ctx.strokeStyle = 'rgba(29, 47, 64, 0.7)';
    ctx.lineWidth = 2;
    const farCranes = [1040, 1105, 1168];
    for (const cx of farCranes) {
      ctx.beginPath();
      ctx.moveTo(cx, waterTopY - 10);
      ctx.lineTo(cx + 4, waterTopY - 58);
      ctx.moveTo(cx + 16, waterTopY - 10);
      ctx.lineTo(cx + 12, waterTopY - 58);
      ctx.moveTo(cx - 18, waterTopY - 46);
      ctx.lineTo(cx + 34, waterTopY - 46);
      ctx.stroke();
    }

    // Tiny distant shore lights along the horizon
    for (let x = 28; x < w; x += 68) {
      const lit = Math.sin(x * 0.13) > -0.2;
      if (lit) {
        ctx.fillStyle = 'rgba(255, 210, 138, 0.42)';
        ctx.fillRect(x, waterTopY - 12, 2.5, 2);
      }
    }
    ctx.restore();
  }

  _drawClouds(ctx) {
    ctx.save();
    for (const c of this.clouds) {
      const grad = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.w * 0.52);
      grad.addColorStop(0, `rgba(218, 206, 204, ${c.alpha})`);
      grad.addColorStop(1, 'rgba(218, 206, 204, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.52, c.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawGulls(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 232, 242, 0.58)';
    ctx.lineWidth = 1.6;
    for (const g of this.gulls) {
      const flap = Math.sin(this.elapsed * 5.2 + g.phase) * 4 * g.scale;
      const span = 9 * g.scale;
      ctx.beginPath();
      ctx.moveTo(g.x - span, g.y + flap);
      ctx.quadraticCurveTo(g.x - span * 0.4, g.y - 3 * g.scale, g.x, g.y);
      ctx.quadraticCurveTo(g.x + span * 0.4, g.y - 3 * g.scale, g.x + span, g.y + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawWaterBackground(ctx, w, waterTopY, quayEdgeY) {
    const water = ctx.createLinearGradient(0, waterTopY, 0, quayEdgeY);
    water.addColorStop(0, '#20425d');
    water.addColorStop(0.45, '#16344d');
    water.addColorStop(1, '#0e2538');
    ctx.fillStyle = water;
    ctx.fillRect(0, waterTopY, w, quayEdgeY - waterTopY);

    // Horizon warm dusk reflection shimmer
    const refl = ctx.createRadialGradient(w * 0.62, waterTopY + 12, 8, w * 0.62, waterTopY + 12, 320);
    refl.addColorStop(0, 'rgba(245, 182, 108, 0.22)');
    refl.addColorStop(1, 'rgba(245, 182, 108, 0)');
    ctx.fillStyle = refl;
    ctx.fillRect(0, waterTopY, w, quayEdgeY - waterTopY);

    // Animated horizontal wave ripples
    ctx.save();
    for (let row = 0; row < 10; row++) {
      const y = waterTopY + 10 + row * 14;
      const speed = 16 + row * 4;
      const offset = (this.elapsed * speed) % 120;
      const alpha = 0.08 + (row / 10) * 0.09;
      ctx.strokeStyle = `rgba(170, 212, 238, ${alpha})`;
      ctx.lineWidth = 1.2 + (row / 10) * 0.8;

      ctx.beginPath();
      for (let x = -120; x <= w + 120; x += 120) {
        const sx = x + offset + (row % 2 === 0 ? 0 : 60);
        const waveY = y + Math.sin(this.elapsed * 1.8 + row + x * 0.02) * 1.6;
        ctx.moveTo(sx, waveY);
        ctx.lineTo(sx + 48 + row * 2, waveY);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawWaterForeground(ctx, w, quayEdgeY) {
    ctx.save();
    // Subtle dark reflection under the quay seawall lip
    const lipShadow = ctx.createLinearGradient(0, quayEdgeY - 24, 0, quayEdgeY);
    lipShadow.addColorStop(0, 'rgba(8, 18, 28, 0)');
    lipShadow.addColorStop(1, 'rgba(8, 18, 28, 0.55)');
    ctx.fillStyle = lipShadow;
    ctx.fillRect(0, quayEdgeY - 24, w, 24);

    // Animated white foam crest lapping against the concrete seawall
    ctx.strokeStyle = 'rgba(205, 232, 248, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const wave = Math.sin(this.elapsed * 2.6 + x * 0.035) * 2.0;
      if (x === 0) {
        ctx.moveTo(x, quayEdgeY - 2 + wave);
      } else {
        ctx.lineTo(x, quayEdgeY - 2 + wave);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawDockPlatform(ctx, w, h, quayEdgeY) {
    // Vertical seawall concrete face
    const wallGrad = ctx.createLinearGradient(0, quayEdgeY, 0, quayEdgeY + 26);
    wallGrad.addColorStop(0, '#495664');
    wallGrad.addColorStop(0.5, '#313d49');
    wallGrad.addColorStop(1, '#202932');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, quayEdgeY, w, 26);

    // Subtle concrete coping bevel highlight
    ctx.fillStyle = '#6f7e8e';
    ctx.fillRect(0, quayEdgeY, w, 3);

    // Main horizontal concrete apron with cached procedural grain pattern
    const apronY = quayEdgeY + 26;
    ctx.fillStyle = this.concretePattern || '#2c3640';
    ctx.fillRect(0, apronY, w, h - apronY);

    // Depth shading gradient across the apron (darker toward bottom foreground)
    const apronShade = ctx.createLinearGradient(0, apronY, 0, h);
    apronShade.addColorStop(0, 'rgba(18, 26, 34, 0.25)');
    apronShade.addColorStop(0.35, 'rgba(255, 255, 255, 0.02)');
    apronShade.addColorStop(1, 'rgba(8, 12, 18, 0.42)');
    ctx.fillStyle = apronShade;
    ctx.fillRect(0, apronY, w, h - apronY);
  }

  _drawAtmosphereOverlay(ctx, w, h) {
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(6, 12, 18, 0.32)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }
}

/**
 * Centralized Collision Detection System for HARBOUR CRANE (G0775).
 *
 * Uses both:
 * - Axis-Aligned Bounding Box (AABB) rectangle checks for crane boundaries,
 *   dock platforms, shipping containers, and restricted overhead zones.
 * - Circle-vs-Rectangle / Circle-vs-Circle checks for round harbour obstacles
 *   (floodlight mast bases, bollards, and cable reel).
 *
 * Cooldowns prevent alert spam and false repeated penalties while the player
 * backs away from a contact.
 */
export const COLLISION_PENALTY_POINTS = 25;

export function rectIntersects(a, b) {
  return (
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top
  );
}

export function circleIntersectsRect(circle, rect) {
  const closestX = Math.max(rect.left, Math.min(circle.x, rect.right));
  const closestY = Math.max(rect.top, Math.min(circle.y, rect.bottom));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.r * circle.r;
}

export class CollisionSystem {
  constructor() {
    this.harbourBounds = { left: 285, right: 885 };
    this.dockSurfaceY = 586;

    // Static solid obstacles (circles & rects matching HarbourEnvironment visuals)
    this.obstacles = [
      { id: 'mast-west', label: 'LIGHT MAST', type: 'circle', x: 278, y: 500, r: 14 },
      { id: 'mast-center', label: 'LIGHT MAST', type: 'circle', x: 640, y: 500, r: 14 },
      { id: 'mast-east', label: 'LIGHT MAST', type: 'circle', x: 976, y: 500, r: 14 },
      {
        id: 'yard-stack',
        label: 'CONTAINER YARD',
        type: 'rect',
        left: 992,
        top: 418,
        right: 1246,
        bottom: 562,
      },
      {
        id: 'control-tower',
        label: 'CONTROL TOWER',
        type: 'rect',
        left: 216,
        top: 308,
        right: 262,
        bottom: 496,
      },
    ];

    // Restricted airspace zone where suspended cargo must not enter
    this.restrictedZones = [
      {
        id: 'restricted-quay',
        label: 'RESTRICTED QUAY AIRSPACE',
        left: 0,
        top: 0,
        right: 268,
        bottom: 500,
      },
    ];

    this.activeWarnings = [];
    this.cooldowns = new Map();
    this.totalCollisions = 0;
  }

  reset() {
    this.activeWarnings = [];
    this.cooldowns.clear();
    this.totalCollisions = 0;
  }

  _canTrigger(key, cooldownSec = 1.6) {
    const remaining = this.cooldowns.get(key) || 0;
    if (remaining > 0) return false;
    this.cooldowns.set(key, cooldownSec);
    return true;
  }

  /**
   * Run all collision checks for the current frame.
   *
   * @param {number} dt
   * @param {import('../entities/craneVehicle.js').CraneVehicle} crane
   * @param {import('./cargoManager.js').CargoManager} cargoManager
   * @returns {{ warnings: string[], penalty: number, triggerDrop: boolean }}
   */
  update(dt, crane, cargoManager) {
    // Tick down cooldowns
    for (const [key, val] of this.cooldowns.entries()) {
      const next = val - dt;
      if (next <= 0) this.cooldowns.delete(key);
      else this.cooldowns.set(key, next);
    }

    const warnings = [];
    let penalty = 0;
    let triggerDrop = false;

    // 1. Crane vs harbour boundaries (prevent invalid movement)
    if (crane.x <= this.harbourBounds.left + 0.5 && crane.vx < -5) {
      crane.x = this.harbourBounds.left;
      crane.vx = 0;
      if (this._canTrigger('crane-bound-left', 1.8)) {
        warnings.push('BOUNDARY: HARBOUR WEST LIMIT');
      }
    } else if (crane.x >= this.harbourBounds.right - 0.5 && crane.vx > 5) {
      crane.x = this.harbourBounds.right;
      crane.vx = 0;
      if (this._canTrigger('crane-bound-right', 1.8)) {
        warnings.push('BOUNDARY: HARBOUR EAST LIMIT');
      }
    }

    const cargo = cargoManager.attachedCargo;
    if (!cargo) {
      this.activeWarnings = warnings;
      return { warnings, penalty, triggerDrop };
    }

    const cargoBounds = cargo.getBounds();

    // 2. Suspended cargo vs other resting shipping containers (AABB)
    for (const other of cargoManager.containers) {
      if (other === cargo || other.status === 'ATTACHED') continue;
      const otherBounds = other.getBounds();
      if (rectIntersects(cargoBounds, otherBounds)) {
        // Gentle separation upward if cargo is lowered onto another container
        if (cargoBounds.bottom > otherBounds.top && cargoBounds.top < otherBounds.top) {
          cargo.y = otherBounds.top - cargo.height;
          if (crane.cableVelocity > 0) crane.cableVelocity = 0;
        }
        if (this._canTrigger(`cargo-hit-${other.id}`, 1.8)) {
          this.totalCollisions += 1;
          penalty += COLLISION_PENALTY_POINTS;
          warnings.push(`COLLISION: ${cargo.code} HIT ${other.code} (-${COLLISION_PENALTY_POINTS} PTS)`);
        }
      }
    }

    // 3. Suspended cargo vs dock platform surface (AABB ground clamp)
    if (cargoBounds.bottom >= this.dockSurfaceY) {
      cargo.y = this.dockSurfaceY - cargo.height;
      if (crane.cableVelocity > 0) {
        // Hard slam onto dock triggers cargo drop failure
        if (crane.cableVelocity > 110) {
          triggerDrop = true;
          warnings.push(`HARD IMPACT: ${cargo.code} SLAMMED DOCK!`);
        } else if (this._canTrigger('cargo-dock', 1.6)) {
          warnings.push('DOCK CONTACT: LOWER GENTLY WITH SHIFT');
        }
        crane.cableVelocity = 0;
      }
    }

    // 4. Suspended cargo vs harbour obstacles (circle + rect checks)
    for (const obs of this.obstacles) {
      const hit =
        obs.type === 'circle'
          ? circleIntersectsRect(obs, cargoBounds)
          : rectIntersects(cargoBounds, obs);

      if (hit && this._canTrigger(`obs-${obs.id}`, 2.0)) {
        this.totalCollisions += 1;
        penalty += COLLISION_PENALTY_POINTS;
        warnings.push(`OBSTACLE HIT: ${obs.label} (-${COLLISION_PENALTY_POINTS} PTS)`);
      }
    }

    // 5. Suspended cargo vs restricted airspace zones (AABB)
    for (const rz of this.restrictedZones) {
      if (rectIntersects(cargoBounds, rz)) {
        if (this._canTrigger(`rz-${rz.id}`, 2.2)) {
          penalty += COLLISION_PENALTY_POINTS;
          warnings.push(`WARNING: ${rz.label} (-${COLLISION_PENALTY_POINTS} PTS)`);
        }
      }
    }

    this.activeWarnings = warnings;
    return { warnings, penalty, triggerDrop };
  }
}

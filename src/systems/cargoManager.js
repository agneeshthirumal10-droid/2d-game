import { CargoContainer } from '../entities/cargoContainer.js';
import { CargoZone } from '../entities/cargoZone.js';

/**
 * Reusable Cargo Management System for HARBOUR CRANE (G0775).
 * Owns pickup points, delivery target zones, multiple shipping containers,
 * hook alignment detection, single-cargo attachment, scoring (+50 pickup),
 * and user feedback notifications.
 */
export const PICKUP_POINTS = 50;
export const FAIL_PENALTY_POINTS = 75;

export class CargoManager {
  constructor() {
    this.zones = [];
    this.containers = [];
    this.pickupZone = null;
    this.deliveryZone = null;

    this.attachedCargo = null;
    this.score = 0;
    this.notification = null;

    // Forgiving alignment tolerances around container top lifting lug
    this.alignToleranceX = 32;
    this.alignToleranceY = 28;

    this.setupDefaultHarbourCargo();
  }

  /**
   * Populate the harbour apron with clearly separated pickup & delivery zones
   * and three visually distinguishable shipping containers.
   */
  setupDefaultHarbourCargo() {
    const padY = 586;

    this.pickupZone = new CargoZone({
      id: 'pickup-a',
      kind: 'PICKUP',
      label: 'PICKUP ZONE A',
      x: 472,
      y: padY,
      width: 176,
      height: 12,
      accentColor: '#f5b041',
    });

    this.deliveryZone = new CargoZone({
      id: 'delivery-b',
      kind: 'DELIVERY',
      label: 'DELIVERY TARGET B',
      x: 782,
      y: padY,
      width: 168,
      height: 12,
      accentColor: '#3ecf8e',
    });

    this.zones = [this.pickupZone, this.deliveryZone];

    this.containers = [
      new CargoContainer({
        id: 'HC-0412',
        x: 484,
        y: padY - 34,
        width: 74,
        height: 34,
        weightTons: 18.5,
        type: 'STD',
        color: '#265c85',
        status: 'WAITING',
      }),
      new CargoContainer({
        id: 'RF-2208',
        x: 566,
        y: padY - 34,
        width: 70,
        height: 34,
        weightTons: 22.0,
        type: 'REEFER',
        color: '#2d6a56',
        status: 'WAITING',
      }),
      new CargoContainer({
        id: 'HZ-0775',
        x: 487,
        y: padY - 68,
        width: 68,
        height: 34,
        weightTons: 26.5,
        type: 'HAZMAT',
        color: '#9e3e2f',
        status: 'WAITING',
      }),
    ];
  }

  /**
   * Display a short status/confirmation toast message in the HUD.
   */
  notify(text, color = '#f5b041', duration = 2.4) {
    this.notification = { text, color, timer: duration, duration };
  }

  /**
   * Reset all cargo containers, attachment state, score, and notifications.
   */
  reset() {
    this.attachedCargo = null;
    this.score = 0;
    this.notification = null;
    for (const c of this.containers) {
      c.reset();
    }
  }

  /**
   * Check whether another waiting/delivered container sits directly on top of `target`.
   */
  isBlockedFromAbove(target) {
    const tBounds = target.getBounds();
    for (const other of this.containers) {
      if (other === target || other.status === 'ATTACHED') continue;
      const oBounds = other.getBounds();
      const horizontalOverlap = oBounds.left < tBounds.right - 6 && oBounds.right > tBounds.left + 6;
      const restingAbove = oBounds.bottom <= tBounds.top + 4 && tBounds.top - oBounds.bottom < 12;
      if (horizontalOverlap && restingAbove) {
        return true;
      }
    }
    return false;
  }

  /**
   * Find the closest waiting container aligned with the hook pickup point.
   */
  findAlignedCargo(hookPos) {
    let best = null;
    let bestDist = Infinity;

    for (const c of this.containers) {
      if (c.status !== 'WAITING') continue;
      const lug = c.getPickupPoint();
      const dx = Math.abs(hookPos.x - lug.x);
      const dy = Math.abs(hookPos.y - lug.y);

      if (dx <= this.alignToleranceX && dy <= this.alignToleranceY) {
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) {
          bestDist = dist;
          best = c;
        }
      }
    }

    return best;
  }

  /**
   * Attempt to attach a cargo container to the crane hook (triggered by SPACE).
   * Enforces single-cargo rule, alignment proximity, and stack clearance.
   */
  tryAttachCargo(hookPos) {
    if (this.attachedCargo) {
      this.notify(
        `ALREADY CARRYING ${this.attachedCargo.code} — CANNOT ATTACH MULTIPLE CARGO`,
        '#ff6959',
        2.5
      );
      return false;
    }

    const candidate = this.findAlignedCargo(hookPos);
    if (!candidate) {
      this.notify('INVALID PICKUP — ALIGN HOOK ABOVE A CONTAINER LUG', '#f5b041', 2.4);
      return false;
    }

    if (this.isBlockedFromAbove(candidate)) {
      this.notify(`BLOCKED — LIFT TOP CARGO ABOVE ${candidate.code} FIRST`, '#f5b041', 2.5);
      return false;
    }

    // Attach cargo cleanly to hook saddle
    this.attachedCargo = candidate;
    candidate.status = 'ATTACHED';
    candidate.highlighted = false;
    candidate.aligned = false;
    candidate.triggerAttachAnimation();

    // Award pickup points
    this.score += PICKUP_POINTS;
    this.notify(
      `+${PICKUP_POINTS} PTS  •  ATTACHED ${candidate.code} (${candidate.weightTons.toFixed(1)}T)`,
      '#3ecf8e',
      2.6
    );
    return true;
  }

  /**
   * Drop the currently attached cargo due to critical stability failure.
   * Detaches cargo, lets it fall onto the dock apron, penalizes score, and notifies player.
   */
  dropFailedCargo() {
    if (!this.attachedCargo) return null;

    const failed = this.attachedCargo;
    this.attachedCargo = null;
    failed.status = 'FAILED';
    failed.rotation = 0;
    failed.vy = 20;
    failed.highlighted = false;
    failed.aligned = false;

    this.score = Math.max(0, this.score - FAIL_PENALTY_POINTS);
    this.notify(
      `CARGO FAILED! ${failed.code} DROPPED  •  -${FAIL_PENALTY_POINTS} PTS`,
      '#ff5b4d',
      3.4
    );
    return failed;
  }

  /**
   * Award careful transportation bonus points.
   */
  awardSteadyBonus(points = 10) {
    this.score += points;
    this.notify(`+${points} PTS  •  STEADY TRANSPORT BONUS`, '#3ecf8e', 2.0);
  }

  /**
   * Update zone animations, hook alignment highlights, attached cargo follow logic,
   * falling failed cargo gravity drop, and floating notification timer.
   * @param {number} dt
   * @param {{ x: number, y: number }} [hookPos]
   * @param {number} [hookSwingAngle=0]
   */
  update(dt, hookPos = null, hookSwingAngle = 0) {
    for (const zone of this.zones) {
      zone.update(dt);
    }

    if (this.notification) {
      this.notification.timer -= dt;
      if (this.notification.timer <= 0) {
        this.notification = null;
      }
    }

    // Keep attached cargo locked to the crane hook position & gentle sway
    if (this.attachedCargo && hookPos) {
      this.attachedCargo.x = hookPos.x - this.attachedCargo.width / 2;
      this.attachedCargo.y = hookPos.y + 4;
      this.attachedCargo.rotation = hookSwingAngle;
    }

    // Animate any dropped FAILED cargo falling onto the dock apron
    const groundY = 586;
    for (const c of this.containers) {
      if (c.status === 'FAILED') {
        const floorY = groundY - c.height;
        if (c.y < floorY) {
          c.vy += 980 * dt;
          c.y += c.vy * dt;
          if (c.y >= floorY) {
            c.y = floorY;
            c.vy = Math.abs(c.vy) > 90 ? -c.vy * 0.22 : 0;
          }
        }
      }
    }

    const alignedCandidate =
      !this.attachedCargo && hookPos ? this.findAlignedCargo(hookPos) : null;

    for (const c of this.containers) {
      c.aligned = Boolean(
        alignedCandidate && c === alignedCandidate && !this.isBlockedFromAbove(c)
      );
      c.highlighted = Boolean(
        !this.attachedCargo &&
          !c.aligned &&
          hookPos &&
          c.status === 'WAITING' &&
          c.containsPoint(hookPos.x, hookPos.y, 18)
      );
      c.update(dt);
    }
  }

  /**
   * Return manifest summary counts and score for the HUD.
   */
  getStatusSummary() {
    let waiting = 0;
    let attached = 0;
    let delivered = 0;
    let failed = 0;
    let totalWeightTons = 0;

    for (const c of this.containers) {
      totalWeightTons += c.weightTons;
      if (c.status === 'DELIVERED') delivered += 1;
      else if (c.status === 'ATTACHED') attached += 1;
      else if (c.status === 'FAILED') failed += 1;
      else waiting += 1;
    }

    return {
      total: this.containers.length,
      waiting,
      attached,
      delivered,
      failed,
      totalWeightTons,
      score: this.score,
    };
  }

  /**
   * Render pickup/delivery pads followed by resting containers, then attached cargo on top.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (const zone of this.zones) {
      zone.render(ctx);
    }

    for (const c of this.containers) {
      if (c !== this.attachedCargo) {
        c.render(ctx);
      }
    }

    if (this.attachedCargo) {
      this.attachedCargo.render(ctx);
    }
  }
}

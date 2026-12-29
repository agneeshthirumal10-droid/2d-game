import { CargoContainer } from '../entities/cargoContainer.js';
import { CargoZone } from '../entities/cargoZone.js';

/**
 * Reusable Cargo Management System for HARBOUR CRANE (G0775).
 * Owns pickup points, delivery target zones, multiple shipping containers,
 * hook alignment detection, single-cargo attachment, scoring (+50 pickup),
 * and user feedback notifications.
 */
export const PICKUP_POINTS = 50;
export const DELIVERY_POINTS = 200;
export const PERFECT_STABILITY_BONUS = 100;
export const FAST_DELIVERY_BONUS = 50;
export const FAIL_PENALTY_POINTS = 75;

export class CargoManager {
  constructor() {
    this.zones = [];
    this.containers = [];
    this.pickupZone = null;
    this.deliveryZone = null;
    this.deliveryZones = [];

    this.attachedCargo = null;
    this.score = 0;
    this.notification = null;
    this.currentLevel = 1;

    // Forgiving alignment tolerances around container top lifting lug
    this.alignToleranceX = 32;
    this.alignToleranceY = 28;

    this.setupTrainingLevel();
  }

  /**
   * Switch between Level 1 (Training) and Level 2 (Challenge).
   */
  setLevel(level = 1) {
    this.currentLevel = level === 2 ? 2 : 1;
    this.attachedCargo = null;
    this.score = 0;
    this.notification = null;
    if (this.currentLevel === 2) {
      this.setupChallengeLevel();
    } else {
      this.setupTrainingLevel();
    }
  }

  /**
   * Level 2: Harbour Crane Challenge — 3 containers, 3 delivery zones,
   * paired with moving forklifts, wind gusts, countdown timer & lives.
   */
  setupChallengeLevel() {
    const padY = 586;

    this.pickupZone = new CargoZone({
      id: 'pickup-c',
      kind: 'PICKUP',
      label: 'CARGO BAY',
      x: 298,
      y: padY,
      width: 242,
      height: 12,
      accentColor: '#f5b041',
    });

    const d1 = new CargoZone({
      id: 'delivery-c1',
      kind: 'DELIVERY',
      label: 'ZONE A',
      x: 602,
      y: padY,
      width: 108,
      height: 12,
      accentColor: '#3ecf8e',
    });

    const d2 = new CargoZone({
      id: 'delivery-c2',
      kind: 'DELIVERY',
      label: 'ZONE B',
      x: 726,
      y: padY,
      width: 108,
      height: 12,
      accentColor: '#3ecf8e',
    });

    const d3 = new CargoZone({
      id: 'delivery-c3',
      kind: 'DELIVERY',
      label: 'ZONE C',
      x: 850,
      y: padY,
      width: 108,
      height: 12,
      accentColor: '#3ecf8e',
    });

    this.deliveryZone = d1;
    this.deliveryZones = [d1, d2, d3];
    this.zones = [this.pickupZone, d1, d2, d3];

    this.containers = [
      new CargoContainer({
        id: 'CH-201',
        x: 308,
        y: padY - 34,
        width: 72,
        height: 34,
        weightTons: 19.5,
        type: 'STD',
        color: '#265c85',
        status: 'WAITING',
      }),
      new CargoContainer({
        id: 'CH-202',
        x: 386,
        y: padY - 34,
        width: 70,
        height: 34,
        weightTons: 22.5,
        type: 'REEFER',
        color: '#2d6a56',
        status: 'WAITING',
      }),
      new CargoContainer({
        id: 'CH-203',
        x: 462,
        y: padY - 34,
        width: 70,
        height: 34,
        weightTons: 26.0,
        type: 'HAZMAT',
        color: '#9e3e2f',
        status: 'WAITING',
      }),
    ];
  }

  /**
   * Level 1: Harbour Crane Training — simple dock, 2 containers, 2 delivery zones,
   * no moving hazards.
   */
  setupTrainingLevel() {
    const padY = 586;

    this.pickupZone = new CargoZone({
      id: 'pickup-a',
      kind: 'PICKUP',
      label: 'PICKUP ZONE A',
      x: 430,
      y: padY,
      width: 176,
      height: 12,
      accentColor: '#f5b041',
    });

    const delivery1 = new CargoZone({
      id: 'delivery-1',
      kind: 'DELIVERY',
      label: 'DELIVERY ZONE 1',
      x: 684,
      y: padY,
      width: 124,
      height: 12,
      accentColor: '#3ecf8e',
    });

    const delivery2 = new CargoZone({
      id: 'delivery-2',
      kind: 'DELIVERY',
      label: 'DELIVERY ZONE 2',
      x: 826,
      y: padY,
      width: 124,
      height: 12,
      accentColor: '#3ecf8e',
    });

    this.deliveryZone = delivery1;
    this.deliveryZones = [delivery1, delivery2];
    this.zones = [this.pickupZone, delivery1, delivery2];

    this.containers = [
      new CargoContainer({
        id: 'TR-101',
        x: 440,
        y: padY - 34,
        width: 72,
        height: 34,
        weightTons: 16.0,
        type: 'STD',
        color: '#265c85',
        status: 'WAITING',
      }),
      new CargoContainer({
        id: 'TR-102',
        x: 522,
        y: padY - 34,
        width: 72,
        height: 34,
        weightTons: 18.0,
        type: 'REEFER',
        color: '#2d6a56',
        status: 'WAITING',
      }),
    ];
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

    // Award pickup points only once per container (prevent duplicate awards)
    if (!candidate.pickupAwarded) {
      candidate.pickupAwarded = true;
      candidate.attachedAtTime = performance.now();
      this.score += PICKUP_POINTS;
      this.notify(
        `+${PICKUP_POINTS} PTS  •  ATTACHED ${candidate.code} (${candidate.weightTons.toFixed(1)}T)`,
        '#3ecf8e',
        2.6
      );
    } else {
      this.notify(`RE-ATTACHED ${candidate.code}`, '#3ecf8e', 2.0);
    }
    return true;
  }

  /**
   * Compute the resting Y coordinate for a container delivered inside DELIVERY TARGET B,
   * stacking neatly atop any previously delivered containers.
   */
  getDeliverySurfaceY(container, targetZone = null) {
    let surfaceY = targetZone ? targetZone.y : (this.deliveryZone ? this.deliveryZone.y : 586);
    const cLeft = container.x;
    const cRight = container.x + container.width;

    for (const other of this.containers) {
      if (other === container || other.status !== 'DELIVERED') continue;
      const oLeft = other.x;
      const oRight = other.x + other.width;
      const overlaps = cLeft < oRight - 8 && cRight > oLeft + 8;
      if (overlaps && other.y < surfaceY) {
        surfaceY = other.y;
      }
    }
    return surfaceY;
  }

  /**
   * Validate and deliver the currently attached cargo container (triggered by SPACE).
   * Supports any configured delivery zone in `this.deliveryZones`.
   */
  tryReleaseOrDeliverCargo(stabilityState, swingAngleDeg = 0) {
    const cargo = this.attachedCargo;
    if (!cargo) return false;

    const zonePadding = 14;
    const cargoLeft = cargo.x;
    const cargoRight = cargo.x + cargo.width;
    const cargoCenterX = cargo.x + cargo.width / 2;

    const zones = this.deliveryZones.length > 0 ? this.deliveryZones : [this.deliveryZone];
    const matchedZone = zones.find(
      (zone) =>
        zone &&
        cargoCenterX >= zone.x &&
        cargoCenterX <= zone.x + zone.width &&
        cargoLeft >= zone.x - zonePadding &&
        cargoRight <= zone.x + zone.width + zonePadding
    );

    if (!matchedZone) {
      this.notify('INCORRECT ZONE — MOVE CARGO OVER DELIVERY ZONE 1 OR 2', '#f5b041', 2.4);
      return false;
    }

    const surfaceY = this.getDeliverySurfaceY(cargo, matchedZone);
    const cargoBottom = cargo.y + cargo.height;
    const heightAboveSurface = surfaceY - cargoBottom;

    if (heightAboveSurface > 52) {
      this.notify('TOO HIGH — LOWER CARGO CLOSER TO DELIVERY PAD', '#f5b041', 2.3);
      return false;
    }

    if (stabilityState && stabilityState.stability < 60) {
      this.notify(
        `UNSTABLE (${Math.round(stabilityState.stability)}%) — STEADY CARGO TO DELIVER`,
        '#ff5b4d',
        2.5
      );
      return false;
    }

    // Delivery accepted! Snap cleanly onto the delivery pad or stack surface
    cargo.y = surfaceY - cargo.height;
    cargo.rotation = 0;
    cargo.vx = 0;
    cargo.vy = 0;
    cargo.status = 'DELIVERED';
    cargo.highlighted = false;
    cargo.aligned = false;
    this.attachedCargo = null;

    const isPerfect =
      stabilityState &&
      stabilityState.stability >= 90 &&
      Math.abs(swingAngleDeg) <= 5;

    const elapsedSec = cargo.attachedAtTime ? (performance.now() - cargo.attachedAtTime) / 1000 : 99;
    const isFast = elapsedSec <= 18;

    let totalAward = 0;
    if (!cargo.deliveryAwarded) {
      cargo.deliveryAwarded = true;
      totalAward =
        DELIVERY_POINTS +
        (isPerfect ? PERFECT_STABILITY_BONUS : 0) +
        (isFast ? FAST_DELIVERY_BONUS : 0);
      this.score += totalAward;
    }

    const popupLabel = isPerfect && isFast
      ? `+${totalAward} FAST+PERFECT!`
      : isPerfect
        ? `+${totalAward} PERFECT!`
        : isFast
          ? `+${totalAward} FAST!`
          : `+${totalAward}`;
    cargo.triggerDeliveryAnimation(popupLabel);

    // Check if all containers have been delivered
    const summary = this.getStatusSummary();
    if (summary.delivered === summary.total) {
      this.notify(
        `ALL CARGO DELIVERED! SCORE: ${this.score}  •  PRESS R TO REPLAY`,
        '#3ecf8e',
        4.5
      );
    } else if (isPerfect) {
      this.notify(
        `+${DELIVERY_POINTS} +${PERFECT_STABILITY_BONUS} PERFECT STABILITY BONUS  •  ${cargo.code} DELIVERED`,
        '#3ecf8e',
        3.0
      );
    } else {
      this.notify(
        `+${DELIVERY_POINTS} PTS  •  DELIVERED ${cargo.code} SAFELY`,
        '#3ecf8e',
        2.6
      );
    }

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

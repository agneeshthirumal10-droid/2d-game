/**
 * Interactive 7-step tutorial controller for Level 1: Harbour Crane Training.
 * Tracks player actions and renders crisp instruction banners and target highlights.
 */
const STEPS = [
  {
    id: 'move',
    title: '1/7 HORIZONTAL MOVEMENT',
    instruction: 'Press A / D or ← / → to drive the crane along the dock.',
    highlight: 'crane',
  },
  {
    id: 'hook',
    title: '2/7 HOOK MOVEMENT',
    instruction: 'Press W / S or ↑ / ↓ to raise and lower the lifting hook.',
    highlight: 'hook',
  },
  {
    id: 'attach',
    title: '3/7 CARGO ATTACHMENT',
    instruction: 'Lower hook over a container lug in PICKUP ZONE A, then press SPACE.',
    highlight: 'pickup',
  },
  {
    id: 'lift',
    title: '4/7 CARGO LIFTING',
    instruction: 'Hold W or ↑ to lift the attached container clear of the dock.',
    highlight: 'cargo',
  },
  {
    id: 'stability',
    title: '5/7 CARGO STABILITY',
    instruction: 'Keep the stability meter GREEN while transporting (hold SHIFT for precision).',
    highlight: 'stability',
  },
  {
    id: 'transport',
    title: '6/7 SAFE TRANSPORTATION',
    instruction: 'Drive smoothly right to position cargo above DELIVERY ZONE 1 or 2.',
    highlight: 'delivery',
  },
  {
    id: 'release',
    title: '7/7 CARGO RELEASE',
    instruction: 'Lower cargo close to the delivery pad and press SPACE to deliver!',
    highlight: 'delivery',
  },
];

export class TrainingTutorial {
  constructor() {
    this.stepIndex = 0;
    this.completed = false;
    this.startCraneX = 570;
    this.startCableLength = 104;
    this.hasMoved = false;
    this.hasHoisted = false;
    this.hasLifted = false;
    this.steadyTimer = 0;
    this.elapsed = 0;
  }

  reset(craneX = 570, cableLength = 104) {
    this.stepIndex = 0;
    this.completed = false;
    this.startCraneX = craneX;
    this.startCableLength = cableLength;
    this.hasMoved = false;
    this.hasHoisted = false;
    this.hasLifted = false;
    this.steadyTimer = 0;
  }

  get currentStep() {
    return this.completed ? null : STEPS[this.stepIndex] || null;
  }

  /**
   * Update tutorial progression based on live crane, cargo, and stability state.
   */
  update(dt, { crane, cargoManager, stabilityState }) {
    this.elapsed += dt;

    const summary = cargoManager.getStatusSummary();
    if (summary.delivered >= summary.total) {
      this.completed = true;
      return;
    }

    if (this.completed) return;

    const carried = cargoManager.attachedCargo;
    const step = STEPS[this.stepIndex];

    if (step.id === 'move') {
      if (Math.abs(crane.x - this.startCraneX) > 22) {
        this.hasMoved = true;
        this.stepIndex = 1;
      }
    } else if (step.id === 'hook') {
      if (Math.abs(crane.cableLength - this.startCableLength) > 16) {
        this.hasHoisted = true;
        this.stepIndex = 2;
      }
    } else if (step.id === 'attach') {
      if (carried) {
        this.stepIndex = 3;
      }
    } else if (step.id === 'lift') {
      if (carried && crane.cableLength < 96) {
        this.hasLifted = true;
        this.stepIndex = 4;
      }
    } else if (step.id === 'stability') {
      if (carried && stabilityState.zone === 'STABLE') {
        this.steadyTimer += dt;
        if (this.steadyTimer >= 1.0) {
          this.stepIndex = 5;
        }
      }
    } else if (step.id === 'transport') {
      if (carried) {
        const cargoCenterX = carried.x + carried.width / 2;
        const overDelivery = cargoManager.deliveryZones.some(
          (z) => cargoCenterX >= z.x && cargoCenterX <= z.x + z.width
        );
        if (overDelivery) {
          this.stepIndex = 6;
        }
      } else {
        this.stepIndex = 2;
      }
    } else if (step.id === 'release') {
      if (summary.delivered >= 1) {
        this.stepIndex = 2; // Loop back cleanly to attach the 2nd container
      }
    }
  }

  /**
   * Render subtle pulsing target highlight overlays for the active tutorial step.
   */
  renderHighlights(ctx, cargoManager) {
    const step = this.currentStep;
    if (!step) return;

    const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(this.elapsed * 4.5));
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);

    if (step.highlight === 'pickup' && cargoManager.pickupZone) {
      const z = cargoManager.pickupZone;
      ctx.strokeStyle = `rgba(245, 176, 65, ${pulse})`;
      ctx.strokeRect(z.x - 4, z.y - 84, z.width + 8, 92);
    } else if (step.highlight === 'delivery') {
      for (const z of cargoManager.deliveryZones) {
        ctx.strokeStyle = `rgba(62, 207, 142, ${pulse})`;
        ctx.strokeRect(z.x - 4, z.y - 84, z.width + 8, 92);
      }
    }

    ctx.restore();
  }

  /**
   * Render the compact Level 1 tutorial guidance banner near the top-center.
   */
  renderBanner(ctx, logicalWidth) {
    const step = this.currentStep;
    if (!step) return;

    const w = 520;
    const h = 44;
    const x = Math.round((logicalWidth - w) / 2);
    const y = 100;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 22, 34, 0.88)';
    ctx.strokeStyle = 'rgba(245, 176, 65, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#f5b041';
    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`LEVEL 1 TRAINING  •  STEP ${step.title}`, x + w / 2, y + 14);

    ctx.fillStyle = '#e6eef6';
    ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(step.instruction, x + w / 2, y + 31);

    ctx.restore();
  }
}

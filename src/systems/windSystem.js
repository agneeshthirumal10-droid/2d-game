/**
 * Coastal wind gust system for Level 2: Harbour Crane Challenge.
 * Applies smooth, predictable horizontal force nudges to suspended cargo
 * and exposes strength/direction for the HUD wind indicator.
 */
export class WindSystem {
  constructor() {
    this.elapsed = 0;
    this.speedKnots = 0; // -20 .. +20 (negative = blowing left, positive = blowing right)
    this.enabled = false;
  }

  reset(enabled = false) {
    this.elapsed = 0;
    this.speedKnots = 0;
    this.enabled = enabled;
  }

  /**
   * Current wind angular force (rad/s²) pushed onto the crane pendulum.
   */
  getSwingTorque() {
    if (!this.enabled) return 0;
    return this.speedKnots * 0.018;
  }

  update(dt) {
    if (!this.enabled) {
      this.speedKnots = 0;
      return;
    }

    this.elapsed += dt;
    // Smooth periodic gusts so wind feels fair and readable
    const base = Math.sin(this.elapsed * 0.55) * 11;
    const gust = Math.sin(this.elapsed * 1.45 + 1.2) * 5;
    this.speedKnots = Math.max(-18, Math.min(18, base + gust));
  }
}

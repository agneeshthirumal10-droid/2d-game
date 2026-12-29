/**
 * Persists best scores, unlocked levels, and delivery stats via localStorage.
 * Safely falls back to in-memory state if storage is unavailable.
 */
const STORAGE_KEY = 'harbour_crane_g0775_progress_v1';

export class ProgressionManager {
  constructor() {
    this.data = this._load();
  }

  _defaultData() {
    return {
      level2Unlocked: false,
      bestScores: { 1: 0, 2: 0 },
      completedLevels: { 1: false, 2: false },
    };
  }

  _load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return this._defaultData();
      const parsed = JSON.parse(raw);
      return {
        level2Unlocked: Boolean(parsed.level2Unlocked),
        bestScores: {
          1: Number(parsed.bestScores?.[1] || 0),
          2: Number(parsed.bestScores?.[2] || 0),
        },
        completedLevels: {
          1: Boolean(parsed.completedLevels?.[1]),
          2: Boolean(parsed.completedLevels?.[2]),
        },
      };
    } catch {
      return this._defaultData();
    }
  }

  _save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }

  isLevelUnlocked(level) {
    if (level === 1) return true;
    return this.data.level2Unlocked;
  }

  getBestScore(level) {
    return this.data.bestScores[level] || 0;
  }

  /**
   * Record completion of a level, update best score, and unlock Level 2 after Level 1.
   */
  recordLevelComplete(level, score) {
    const key = level === 2 ? 2 : 1;
    this.data.completedLevels[key] = true;
    if (key === 1) {
      this.data.level2Unlocked = true;
    }
    if (score > (this.data.bestScores[key] || 0)) {
      this.data.bestScores[key] = score;
    }
    this._save();
  }
}

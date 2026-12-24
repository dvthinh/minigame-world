/**
 * Falling Block Puzzle scoring, combo streak, and speed/level curve.
 */

export const LINE_CLEAR_BASE = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

export const ALL_CLEAR_BONUS = 1000;

export function calculateLineClearScore({
  linesCleared,
  level = 1,
  combo = 0,
  allClear = false,
}) {
  if (linesCleared <= 0) {
    return { total: 0, basePoints: 0, comboBonus: 0, allClearBonus: 0 };
  }

  const safeLevel = Math.max(1, level);
  const base = (LINE_CLEAR_BASE[linesCleared] || linesCleared * 250) * safeLevel;
  const comboBonus = combo > 1 ? (combo - 1) * 50 * safeLevel : 0;
  const allClearBonus = allClear ? ALL_CLEAR_BONUS * safeLevel : 0;

  return {
    total: base + comboBonus + allClearBonus,
    basePoints: base,
    comboBonus,
    allClearBonus,
  };
}

export function getLevelFromLines(totalLines) {
  return Math.max(1, Math.floor(totalLines / 10) + 1);
}

/**
 * Gravity drop interval in seconds for the given level.
 * Starts comfortable (0.78s) and accelerates smoothly down to 0.09s.
 */
export function getDropIntervalForLevel(level) {
  const safeLevel = Math.max(1, level);
  return Math.max(0.09, 0.78 * Math.pow(0.84, safeLevel - 1));
}

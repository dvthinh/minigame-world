/**
 * Bubble Shooter scoring and level progression rules.
 */

export const BASE_POP_POINTS = 10;
export const BASE_DROP_POINTS = 25;
export const BOARD_CLEAR_BONUS = 500;

export function calculateMatchScore({
  poppedCount,
  droppedCount,
  combo,
  level,
  boardCleared = false,
}) {
  if (poppedCount < 3) {
    return {
      total: 0,
      popPoints: 0,
      dropPoints: 0,
      comboBonus: 0,
      clearBonus: 0,
    };
  }

  // Extra points for larger clusters (4+ bubbles)
  const extraClusterMultiplier = poppedCount > 3 ? 1 + (poppedCount - 3) * 0.25 : 1;
  const popPoints = Math.round(poppedCount * BASE_POP_POINTS * extraClusterMultiplier);

  // Detached falling bubbles award escalating points
  const dropPoints = droppedCount > 0 ? Math.round(droppedCount * BASE_DROP_POINTS * (1 + droppedCount * 0.08)) : 0;

  // Consecutive combo multiplier
  const effectiveCombo = Math.max(1, combo);
  const levelScale = 1 + (Math.max(1, level) - 1) * 0.1;
  const rawBase = popPoints + dropPoints;
  const comboBonus = effectiveCombo > 1 ? Math.round(rawBase * (effectiveCombo - 1) * 0.35) : 0;
  const clearBonus = boardCleared ? BOARD_CLEAR_BONUS * Math.max(1, level) : 0;

  const total = Math.round((rawBase + comboBonus) * levelScale) + clearBonus;

  return {
    total,
    popPoints,
    dropPoints,
    comboBonus,
    clearBonus,
  };
}

export function getLevelFromScore(score) {
  return Math.max(1, Math.floor(score / 1500) + 1);
}

export function getMissLimitForLevel(level) {
  // Starts forgiving at 6 misses per new row, tightens smoothly down to 3
  return Math.max(3, 7 - Math.floor((level + 1) / 2));
}

export function getColorCountForLevel(level) {
  // Start with 5 vibrant egg colors, unlock 6th at level 3
  return level >= 3 ? 6 : 5;
}

/**
 * G-Man Toilet: Laser Rush — constants, enemy archetypes, power-ups, collisions, and scoring.
 */

export const CANVAS_WIDTH = 640;
export const CANVAS_HEIGHT = 440;
export const PLAYER_SPEED = 310;
export const MAX_PLAYER_HP = 3;

export const ENEMY_SPECS = {
  cameraman: {
    type: 'cameraman',
    label: 'Cameraman',
    width: 40,
    height: 44,
    hp: 2,
    speed: 115,
    score: 100,
    fireRate: 2.3,
    chargeReward: 14,
  },
  speakerman: {
    type: 'speakerman',
    label: 'Speakerman',
    width: 44,
    height: 46,
    hp: 3,
    speed: 95,
    score: 150,
    fireRate: 1.9,
    chargeReward: 18,
  },
  tvboss: {
    type: 'tvboss',
    label: 'TV-Man Boss',
    width: 74,
    height: 76,
    hp: 18,
    speed: 65,
    score: 600,
    fireRate: 1.25,
    chargeReward: 35,
  },
};

export const POWERUP_TYPES = ['shield', 'spread', 'charge'];

export function createEnemy(type, wave = 1, yOverride = null) {
  const spec = ENEMY_SPECS[type] || ENEMY_SPECS.cameraman;
  const margin = spec.height / 2 + 24;
  const y =
    yOverride !== null
      ? yOverride
      : margin + Math.random() * (CANVAS_HEIGHT - margin * 2);

  const hpScale = type === 'tvboss' ? Math.floor((wave - 1) * 4) : Math.floor((wave - 1) / 3);
  const speedScale = 1 + Math.min(0.85, (wave - 1) * 0.08);

  return {
    id: `en-${Math.random().toString(36).slice(2, 9)}`,
    type: spec.type,
    x: CANVAS_WIDTH + spec.width / 2 + 12,
    y,
    baseY: y,
    width: spec.width,
    height: spec.height,
    hp: spec.hp + hpScale,
    maxHp: spec.hp + hpScale,
    speed: spec.speed * speedScale,
    score: spec.score,
    chargeReward: spec.chargeReward,
    phase: Math.random() * Math.PI * 2,
    fireTimer: 0.7 + Math.random() * spec.fireRate,
    fireRate: Math.max(0.7, spec.fireRate - (wave - 1) * 0.06),
    hitFlash: 0,
    targetX: type === 'tvboss' ? CANVAS_WIDTH - 108 : null,
  };
}

export function boxesOverlap(a, b) {
  return (
    Math.abs(a.x - b.x) * 2 < a.width + b.width &&
    Math.abs(a.y - b.y) * 2 < a.height + b.height
  );
}

export function clampPlayerPosition(x, y, width = 54, height = 56) {
  const halfW = width / 2;
  const halfH = height / 2;
  return {
    x: Math.max(halfW + 10, Math.min(CANVAS_WIDTH * 0.62, x)),
    y: Math.max(halfH + 46, Math.min(CANVAS_HEIGHT - halfH - 14, y)),
  };
}

export function calculateEnemyScore(baseScore, combo = 1, wave = 1) {
  const comboMult = 1 + Math.min(combo - 1, 8) * 0.15;
  const waveMult = 1 + (Math.max(1, wave) - 1) * 0.1;
  return Math.round(baseScore * comboMult * waveMult);
}

export function getWaveFromDefeated(defeatedCount) {
  return Math.max(1, Math.floor(defeatedCount / 8) + 1);
}

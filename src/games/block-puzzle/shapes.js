/**
 * Falling Block Puzzle (Xếp Hình) tetromino shapes, colors, rotation matrices, and 7-bag randomizer.
 */

export const BLOCK_COLORS = {
  cyan: { fill: '#06b6d4', light: '#67e8f9', dark: '#0e7490', glow: 'rgba(34, 211, 238, 0.45)' },
  amber: { fill: '#f59e0b', light: '#fde68a', dark: '#b45309', glow: 'rgba(245, 158, 11, 0.45)' },
  violet: { fill: '#a855f7', light: '#d8b4fe', dark: '#6b21a8', glow: 'rgba(168, 85, 247, 0.45)' },
  emerald: { fill: '#10b981', light: '#6ee7b7', dark: '#047857', glow: 'rgba(16, 185, 129, 0.45)' },
  rose: { fill: '#f43f5e', light: '#fda4af', dark: '#be123c', glow: 'rgba(244, 63, 94, 0.45)' },
  indigo: { fill: '#6366f1', light: '#a5b4fc', dark: '#3730a3', glow: 'rgba(99, 102, 241, 0.45)' },
  orange: { fill: '#f97316', light: '#fdba74', dark: '#c2410c', glow: 'rgba(249, 115, 22, 0.45)' },
};

export const TETROMINOES = {
  I: {
    type: 'I',
    color: 'cyan',
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  },
  O: {
    type: 'O',
    color: 'amber',
    matrix: [
      [1, 1],
      [1, 1],
    ],
  },
  T: {
    type: 'T',
    color: 'violet',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  S: {
    type: 'S',
    color: 'emerald',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
  },
  Z: {
    type: 'Z',
    color: 'rose',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
  },
  J: {
    type: 'J',
    color: 'indigo',
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  L: {
    type: 'L',
    color: 'orange',
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
};

export const TETROMINO_TYPES = Object.keys(TETROMINOES);

export function cloneMatrix(matrix) {
  return matrix.map((row) => row.slice());
}

export function rotateMatrixCW(matrix) {
  const n = matrix.length;
  const result = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      result[c][n - 1 - r] = matrix[r][c];
    }
  }
  return result;
}

export function rotateMatrixCCW(matrix) {
  const n = matrix.length;
  const result = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      result[n - 1 - c][r] = matrix[r][c];
    }
  }
  return result;
}

export function getMatrixCells(matrix) {
  const cells = [];
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (matrix[r][c]) {
        cells.push([r, c]);
      }
    }
  }
  return cells;
}

export function createPiece(type) {
  const def = TETROMINOES[type] || TETROMINOES.T;
  return {
    type: def.type,
    color: def.color,
    matrix: cloneMatrix(def.matrix),
    rotation: 0,
  };
}

/**
 * 7-bag shuffled generator for fair, balanced piece distribution.
 */
export function createShuffledBag() {
  const bag = [...TETROMINO_TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

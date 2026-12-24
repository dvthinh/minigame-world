/**
 * Pure 10x20 falling-block board logic: collision, wall-kick rotation, locking, and line clearing.
 */
import { rotateMatrixCW, rotateMatrixCCW } from './shapes.js';

export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;

export function createBoard(rows = BOARD_ROWS, cols = BOARD_COLS) {
  return Array.from({ length: rows }, () => new Array(cols).fill(null));
}

export function isValidPosition(board, matrix, row, col) {
  const rows = board.length;
  const cols = board[0].length;

  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (!matrix[r][c]) continue;
      const br = row + r;
      const bc = col + c;
      if (bc < 0 || bc >= cols || br >= rows) {
        return false;
      }
      // Cells above the top ceiling (br < 0) are permitted during spawn/rotation
      if (br >= 0 && board[br][bc] !== null) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Attempt to rotate a piece clockwise or counter-clockwise using forgiving wall-kick offsets.
 */
export function tryRotatePiece(board, piece, direction = 1) {
  if (piece.type === 'O') {
    return { rotated: false, matrix: piece.matrix, row: piece.row, col: piece.col };
  }

  const nextMatrix =
    direction >= 0 ? rotateMatrixCW(piece.matrix) : rotateMatrixCCW(piece.matrix);

  // Wall-kick offsets (standard center, left/right nudges, I-piece extended kicks, floor kicks)
  const kicks =
    piece.type === 'I'
      ? [
          [0, 0],
          [0, -1],
          [0, 1],
          [0, -2],
          [0, 2],
          [-1, 0],
          [-2, 0],
        ]
      : [
          [0, 0],
          [0, -1],
          [0, 1],
          [-1, 0],
          [-1, -1],
          [-1, 1],
          [1, 0],
        ];

  for (const [dr, dc] of kicks) {
    const testRow = piece.row + dr;
    const testCol = piece.col + dc;
    if (isValidPosition(board, nextMatrix, testRow, testCol)) {
      return {
        rotated: true,
        matrix: nextMatrix,
        row: testRow,
        col: testCol,
      };
    }
  }

  return { rotated: false, matrix: piece.matrix, row: piece.row, col: piece.col };
}

export function getGhostRow(board, piece) {
  let r = piece.row;
  while (isValidPosition(board, piece.matrix, r + 1, piece.col)) {
    r += 1;
  }
  return r;
}

export function lockPieceToBoard(board, piece) {
  const lockedCells = [];
  for (let r = 0; r < piece.matrix.length; r += 1) {
    for (let c = 0; c < piece.matrix[r].length; c += 1) {
      if (!piece.matrix[r][c]) continue;
      const br = piece.row + r;
      const bc = piece.col + c;
      if (br >= 0 && br < board.length && bc >= 0 && bc < board[0].length) {
        board[br][bc] = {
          color: piece.color,
          popScale: 1.16,
        };
        lockedCells.push({ row: br, col: bc, color: piece.color });
      }
    }
  }
  return lockedCells;
}

export function findCompletedRows(board) {
  const fullRows = [];
  for (let r = 0; r < board.length; r += 1) {
    if (board[r].every((cell) => cell !== null)) {
      fullRows.push(r);
    }
  }
  return fullRows;
}

/**
 * Remove completed rows and collapse rows above them downward.
 */
export function clearCompletedRows(board, fullRows) {
  if (!fullRows || fullRows.length === 0) return [];
  const cols = board[0].length;
  const rowSet = new Set(fullRows);
  const clearedCells = [];

  for (const r of fullRows) {
    for (let c = 0; c < cols; c += 1) {
      if (board[r][c]) {
        clearedCells.push({ row: r, col: c, color: board[r][c].color });
      }
    }
  }

  const remaining = board.filter((_, idx) => !rowSet.has(idx));
  const emptyRows = Array.from({ length: fullRows.length }, () => new Array(cols).fill(null));
  const nextRows = [...emptyRows, ...remaining];

  for (let r = 0; r < board.length; r += 1) {
    board[r] = nextRows[r];
  }

  return clearedCells;
}

export function isBoardEmpty(board) {
  return board.every((row) => row.every((cell) => cell === null));
}

/**
 * Pure 4x4 2048 board logic with tile IDs and movement/merge tracking for smooth animations.
 */

export const GRID_SIZE = 4;

let nextTileId = 1;

export function createTile(value) {
  return {
    id: nextTileId++,
    value,
  };
}

export function createEmptyBoard(size = GRID_SIZE) {
  return Array.from({ length: size }, () => new Array(size).fill(null));
}

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function getEmptyCells(board) {
  const empty = [];
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      if (!board[r][c]) {
        empty.push({ row: r, col: c });
      }
    }
  }
  return empty;
}

export function spawnRandomTile(board, forcedValue = null) {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return null;

  const spot = empty[Math.floor(Math.random() * empty.length)];
  const value = forcedValue ?? (Math.random() < 0.9 ? 2 : 4);
  const tile = createTile(value);
  board[spot.row][spot.col] = tile;

  return {
    row: spot.row,
    col: spot.col,
    tile,
  };
}

export function getMaxTile(board) {
  let max = 0;
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      const val = board[r][c]?.value || 0;
      if (val > max) max = val;
    }
  }
  return max;
}

export function canMove(board) {
  const size = board.length;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const cell = board[r][c];
      if (!cell) return true;
      if (r + 1 < size && board[r + 1][c]?.value === cell.value) return true;
      if (c + 1 < size && board[r][c + 1]?.value === cell.value) return true;
    }
  }
  return false;
}

/**
 * Compress and merge a single line (array of { tile, row, col }) toward index 0.
 * Enforces classic 2048 rule: each tile can merge at most once per move.
 */
function collapseLine(entries) {
  const nonEmpty = entries.filter((e) => e.tile !== null);
  const resultSlots = [];
  const moves = [];
  const merges = [];
  let scoreGained = 0;

  let i = 0;
  while (i < nonEmpty.length) {
    const targetIdx = resultSlots.length;
    const current = nonEmpty[i];
    const next = nonEmpty[i + 1];

    if (next && current.tile.value === next.tile.value) {
      const mergedValue = current.tile.value * 2;
      const mergedTile = createTile(mergedValue);
      resultSlots.push(mergedTile);
      scoreGained += mergedValue;

      moves.push({
        tile: current.tile,
        fromRow: current.row,
        fromCol: current.col,
        targetSlotIndex: targetIdx,
      });
      moves.push({
        tile: next.tile,
        fromRow: next.row,
        fromCol: next.col,
        targetSlotIndex: targetIdx,
      });
      merges.push({
        tile: mergedTile,
        targetSlotIndex: targetIdx,
        value: mergedValue,
      });
      i += 2;
    } else {
      resultSlots.push(current.tile);
      moves.push({
        tile: current.tile,
        fromRow: current.row,
        fromCol: current.col,
        targetSlotIndex: targetIdx,
      });
      i += 1;
    }
  }

  return { resultSlots, moves, merges, scoreGained };
}

/**
 * Execute a directional slide ('left' | 'right' | 'up' | 'down').
 * Returns { board, moved, scoreGained, animations, merges, maxTile }.
 */
export function moveBoard(board, direction) {
  const size = board.length;
  const nextBoard = createEmptyBoard(size);
  const animations = [];
  const merges = [];
  let scoreGained = 0;
  let moved = false;

  for (let lineIdx = 0; lineIdx < size; lineIdx += 1) {
    const coords = [];
    for (let step = 0; step < size; step += 1) {
      if (direction === 'left') coords.push({ row: lineIdx, col: step });
      else if (direction === 'right') coords.push({ row: lineIdx, col: size - 1 - step });
      else if (direction === 'up') coords.push({ row: step, col: lineIdx });
      else if (direction === 'down') coords.push({ row: size - 1 - step, col: lineIdx });
    }

    const entries = coords.map(({ row, col }) => ({
      row,
      col,
      tile: board[row][col],
    }));

    const { resultSlots, moves, merges: lineMerges, scoreGained: lineScore } = collapseLine(entries);
    scoreGained += lineScore;

    for (let idx = 0; idx < resultSlots.length; idx += 1) {
      const dest = coords[idx];
      nextBoard[dest.row][dest.col] = resultSlots[idx];
    }

    for (const mv of moves) {
      const dest = coords[mv.targetSlotIndex];
      if (mv.fromRow !== dest.row || mv.fromCol !== dest.col) {
        moved = true;
      }
      animations.push({
        id: mv.tile.id,
        value: mv.tile.value,
        fromRow: mv.fromRow,
        fromCol: mv.fromCol,
        toRow: dest.row,
        toCol: dest.col,
      });
    }

    for (const mg of lineMerges) {
      const dest = coords[mg.targetSlotIndex];
      moved = true;
      merges.push({
        id: mg.tile.id,
        row: dest.row,
        col: dest.col,
        value: mg.value,
      });
    }
  }

  return {
    board: nextBoard,
    moved,
    scoreGained,
    animations,
    merges,
    maxTile: getMaxTile(nextBoard),
  };
}

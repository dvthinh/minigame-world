import assert from 'node:assert/strict';

import {
  BUBBLE_RADIUS,
  PLAY_LEFT,
  PLAY_RIGHT,
  TOP_OFFSET,
  advanceProjectile,
  computeTrajectory,
  findSnapCell,
  getColsForRow,
  getNeighbors,
  gridToPixel,
  isIndentedRow,
} from '../src/games/bubble-shooter/collision.js';
import {
  BubbleShooterEngine,
  createEmptyRow,
  findColorCluster,
  findFloatingBubbles,
  hasDangerLineBreach,
} from '../src/games/bubble-shooter/engine.js';
import { calculateMatchScore, getLevelFromScore, getMissLimitForLevel } from '../src/games/bubble-shooter/scoring.js';

import {
  BOARD_COLS,
  BOARD_ROWS,
  clearCompletedRows,
  createBoard,
  findCompletedRows,
  getGhostRow,
  isValidPosition,
  lockPieceToBoard,
  tryRotatePiece,
} from '../src/games/block-puzzle/board.js';
import { createPiece, createShuffledBag, rotateMatrixCW } from '../src/games/block-puzzle/shapes.js';
import {
  calculateLineClearScore,
  getDropIntervalForLevel,
  getLevelFromLines,
} from '../src/games/block-puzzle/scoring.js';
import { BlockPuzzleEngine } from '../src/games/block-puzzle/engine.js';

import {
  canMove as canMove2048,
  createEmptyBoard as create2048Board,
  createTile,
  moveBoard as move2048Board,
} from '../src/games/game-2048/board.js';
import { Game2048Engine } from '../src/games/game-2048/engine.js';

import {
  clampPlayerPosition,
  createEnemy,
} from '../src/games/gman-toilet/entities.js';
import { GManToiletEngine } from '../src/games/gman-toilet/engine.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
  }
}

console.log('\n=== Bubble Shooter Engine Tests ===');

test('Hex grid parity keeps existing bubbles horizontally aligned after row push', () => {
  const beforeX = gridToPixel(0, 3, 0).x;
  const afterX = gridToPixel(1, 3, 1).x; // row 0 becomes row 1 when parity flips 0 -> 1
  assert.equal(beforeX, afterX);
  assert.equal(isIndentedRow(0, 0), false);
  assert.equal(isIndentedRow(1, 1), false);
  assert.equal(getColsForRow(0, 1), 10);
  assert.equal(getColsForRow(1, 1), 11);
});

test('Hex neighbor symmetry holds for both even and odd rows', () => {
  for (const parity of [0, 1]) {
    for (let r = 0; r < 6; r += 1) {
      const cols = getColsForRow(r, parity);
      for (let c = 0; c < cols; c += 1) {
        const neighbors = getNeighbors(r, c, parity, 10);
        for (const n of neighbors) {
          const back = getNeighbors(n.row, n.col, parity, 10);
          const hasSelf = back.some((b) => b.row === r && b.col === c);
          assert.equal(hasSelf, true, `Asymmetric neighbor (${r},${c}) <-> (${n.row},${n.col})`);
        }
      }
    }
  }
});

test('Projectile reflects off left and right walls accurately', () => {
  const grid = [createEmptyRow(0, 0), createEmptyRow(1, 0)];
  const leftRes = advanceProjectile(
    { x: PLAY_LEFT + BUBBLE_RADIUS + 4, y: 300, vx: -500, vy: -100 },
    0.04,
    grid,
    0
  );
  assert.equal(leftRes.bounced, true);
  assert.ok(leftRes.vx > 0, 'vx should invert to positive after left wall bounce');

  const rightRes = advanceProjectile(
    { x: PLAY_RIGHT - BUBBLE_RADIUS - 4, y: 300, vx: 500, vy: -100 },
    0.04,
    grid,
    0
  );
  assert.equal(rightRes.bounced, true);
  assert.ok(rightRes.vx < 0, 'vx should invert to negative after right wall bounce');
});

test('Projectile hits top ceiling and snaps to empty row 0 slot', () => {
  const grid = [createEmptyRow(0, 0), createEmptyRow(1, 0)];
  const res = advanceProjectile({ x: 240, y: TOP_OFFSET + BUBBLE_RADIUS + 4, vx: 0, vy: -400 }, 0.03, grid, 0);
  assert.equal(res.hit, true);
  assert.equal(res.hitCell, null);
  const snap = findSnapCell(res.x, res.y, grid, 0, null);
  assert.equal(snap.row, 0);
  assert.ok(snap.col >= 0 && snap.col < 11);
});

test('Trajectory computes bounce waypoints and snap target', () => {
  const grid = [createEmptyRow(0, 0)];
  const traj = computeTrajectory(240, 600, -Math.PI + 0.45, grid, 0, 2);
  assert.ok(traj.points.length >= 3, 'Angled shot should bounce at least once off side wall');
  assert.ok(traj.snapCell !== null);
});

test('Match-3 detection and floating bubble drop detection work accurately', () => {
  const grid = [createEmptyRow(0, 0), createEmptyRow(1, 0), createEmptyRow(2, 0)];
  // Anchor bridge on row 0: (0,2), (0,3), (0,4) same color 1
  grid[0][2] = { colorId: 1 };
  grid[0][3] = { colorId: 1 };
  grid[0][4] = { colorId: 1 };
  // Hanging egg of different color 2 attached below (0,3)
  grid[1][2] = { colorId: 2 };
  grid[2][2] = { colorId: 3 };

  const cluster = findColorCluster(grid, 0, 3, 0);
  assert.equal(cluster.length, 3);

  // Clear the matched bridge
  for (const cell of cluster) {
    grid[cell.row][cell.col] = null;
  }

  const floating = findFloatingBubbles(grid, 0);
  assert.equal(floating.length, 2, 'Both hanging eggs should detach and fall');
});

test('Bubble Shooter scoring scales with cluster size, drops, and combos', () => {
  const small = calculateMatchScore({ poppedCount: 3, droppedCount: 0, combo: 1, level: 1 });
  const big = calculateMatchScore({ poppedCount: 5, droppedCount: 4, combo: 3, level: 2 });
  assert.equal(small.total, 30);
  assert.ok(big.total > small.total * 4);
  assert.equal(getLevelFromScore(0), 1);
  assert.equal(getLevelFromScore(3000), 3);
  assert.ok(getMissLimitForLevel(1) >= getMissLimitForLevel(5));
});

test('Bubble Shooter engine handles landing, match scoring, and danger line game over', () => {
  let gameOverCalled = false;
  const engine = new BubbleShooterEngine({
    onGameOver: () => {
      gameOverCalled = true;
    },
  });

  // Clear board and set up deterministic match-3
  engine.grid = Array.from({ length: 16 }, (_, r) => createEmptyRow(r, engine.rowParity));
  engine.grid[0][4] = { colorId: 0, scale: 1, wobble: 0 };
  engine.grid[0][5] = { colorId: 0, scale: 1, wobble: 0 };
  const targetPos = gridToPixel(0, 6, engine.rowParity);
  engine.handleLanding(targetPos.x, targetPos.y, 0, { row: 0, col: 5 });
  assert.ok(engine.score > 0, 'Matching 3 eggs should award points');

  // Place bubble deep enough to breach danger line
  engine.grid[14][3] = { colorId: 1, scale: 1, wobble: 0 };
  assert.equal(hasDangerLineBreach(engine.grid, engine.rowParity), true);
  engine.handleLanding(gridToPixel(0, 0, engine.rowParity).x, gridToPixel(0, 0, engine.rowParity).y, 2, null);
  assert.equal(engine.status, 'gameover');
  assert.equal(gameOverCalled, true);
});

console.log('\n=== Falling Block Puzzle Engine Tests ===');

test('10x20 board validates boundaries, collisions, and wall-kick rotation', () => {
  const board = createBoard(BOARD_ROWS, BOARD_COLS);
  const tPiece = createPiece('T');
  tPiece.row = 0;
  tPiece.col = 3;

  assert.equal(isValidPosition(board, tPiece.matrix, 0, 3), true);
  assert.equal(isValidPosition(board, tPiece.matrix, 0, -1), false);
  assert.equal(isValidPosition(board, tPiece.matrix, 0, 8), false);

  // Rotate near left wall using wall kick
  const iPiece = createPiece('I');
  iPiece.matrix = rotateMatrixCW(iPiece.matrix); // vertical I
  iPiece.row = 4;
  iPiece.col = -2; // right against left edge
  const kicked = tryRotatePiece(board, iPiece, 1);
  assert.equal(kicked.rotated, true);
  assert.ok(kicked.col >= 0, 'Wall kick should shift rotated I-piece inside board bounds');
});

test('Automatic gravity moves falling piece downward over time', () => {
  const engine = new BlockPuzzleEngine();
  const initialRow = engine.activePiece.row;
  // Advance 1.0s in 50ms chunks (Level 1 drop interval is 0.78s)
  for (let i = 0; i < 20; i += 1) {
    engine.update(0.05);
  }
  assert.ok(engine.activePiece.row > initialRow, 'Piece must automatically fall downward');
});

test('Arrow-key style rotation, horizontal movement, and hard drop work cleanly', () => {
  const engine = new BlockPuzzleEngine();
  engine.spawnPieceByType('T');
  const startCol = engine.activePiece.col;
  const beforeMatrix = JSON.stringify(engine.activePiece.matrix);

  assert.equal(engine.moveHorizontal(-1), true);
  assert.equal(engine.activePiece.col, startCol - 1);

  assert.equal(engine.rotate(1), true);
  assert.notEqual(JSON.stringify(engine.activePiece.matrix), beforeMatrix);

  const expectedGhost = getGhostRow(engine.board, engine.activePiece);
  assert.ok(expectedGhost > engine.activePiece.row);
  const dropped = engine.hardDrop();
  assert.ok(dropped > 0);
  assert.ok(engine.score >= dropped * 2);
});

test('Completed rows clear and upper rows collapse downward with combo scoring', () => {
  const board = createBoard(BOARD_ROWS, BOARD_COLS);
  // Fill bottom 2 rows completely, plus a marker block at row 17 col 0
  for (let c = 0; c < BOARD_COLS; c += 1) {
    board[18][c] = { color: 'cyan', popScale: 1 };
    board[19][c] = { color: 'indigo', popScale: 1 };
  }
  board[17][0] = { color: 'rose', popScale: 1 };

  const fullRows = findCompletedRows(board);
  assert.deepEqual(fullRows, [18, 19]);

  const cleared = clearCompletedRows(board, fullRows);
  assert.equal(cleared.length, 20);
  assert.equal(board[19][0]?.color, 'rose', 'Row 17 block should collapse down 2 rows to row 19');
  assert.equal(board[17][0], null);

  const scoreInfo = calculateLineClearScore({ linesCleared: 2, level: 2, combo: 2 });
  assert.equal(scoreInfo.basePoints, 600);
  assert.equal(scoreInfo.comboBonus, 100);
  assert.equal(scoreInfo.total, 700);
  assert.equal(getLevelFromLines(25), 3);
  assert.ok(getDropIntervalForLevel(5) < getDropIntervalForLevel(1));
});

test('7-bag generator contains all 7 unique tetrominoes and top-out triggers Game Over', () => {
  const bag = createShuffledBag();
  assert.equal(bag.length, 7);
  assert.equal(new Set(bag).size, 7);

  let gameOverCalled = false;
  const engine = new BlockPuzzleEngine({
    onGameOver: () => {
      gameOverCalled = true;
    },
  });

  // Block the top spawn area so the next piece cannot fit
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < BOARD_COLS; c += 1) {
      engine.board[r][c] = { color: 'amber', popScale: 1 };
    }
  }
  const spawned = engine.spawnPieceByType('O');
  assert.equal(spawned, false);
  assert.equal(engine.status, 'gameover');
  assert.equal(gameOverCalled, true);
});

console.log('\n=== Game 2048 Engine Tests ===');

test('2048 merges equal tiles once per move without double-merging chains', () => {
  const board = create2048Board(4);
  board[0] = [createTile(2), createTile(2), createTile(4), null];
  board[1] = [createTile(2), createTile(2), createTile(2), createTile(2)];

  const res = move2048Board(board, 'left');
  assert.equal(res.moved, true);
  assert.deepEqual(
    res.board[0].map((c) => (c ? c.value : 0)),
    [4, 4, 0, 0],
    '[2,2,4,0] sliding left must become [4,4,0,0], not [8,0,0,0]'
  );
  assert.deepEqual(
    res.board[1].map((c) => (c ? c.value : 0)),
    [4, 4, 0, 0],
    '[2,2,2,2] sliding left must become [4,4,0,0]'
  );
  assert.equal(res.scoreGained, 12);
});

test('2048 supports all four directions and rejects no-op moves', () => {
  const board = create2048Board(4);
  board[0][0] = createTile(8);
  board[3][0] = createTile(8);

  const up = move2048Board(board, 'up');
  assert.equal(up.moved, true);
  assert.equal(up.board[0][0].value, 16);
  assert.equal(up.board[3][0], null);

  const noopLeft = move2048Board(up.board, 'left');
  assert.equal(noopLeft.moved, false);

  const right = move2048Board(up.board, 'right');
  assert.equal(right.moved, true);
  assert.equal(right.board[0][3].value, 16);

  const down = move2048Board(right.board, 'down');
  assert.equal(down.moved, true);
  assert.equal(down.board[3][3].value, 16);
});

test('2048 engine triggers 2048 win banner, supports Undo, and detects Game Over', () => {
  let gameOverCalled = false;
  const engine = new Game2048Engine({
    onGameOver: () => {
      gameOverCalled = true;
    },
  });

  // Deterministic 1024 + 1024 merge -> 2048 win banner
  engine.board = create2048Board(4);
  engine.board[0][0] = createTile(1024);
  engine.board[0][1] = createTile(1024);
  engine.score = 100;
  engine.moves = 5;

  assert.equal(engine.move('left'), true);
  assert.equal(engine.maxTile, 2048);
  assert.equal(engine.won2048, true);
  assert.equal(engine.showingWinBanner, true);
  assert.equal(engine.score, 2148);

  // Undo restores previous board & score cleanly
  assert.equal(engine.undo(), true);
  assert.equal(engine.score, 100);
  assert.equal(engine.moves, 5);
  assert.equal(engine.board[0][0].value, 1024);
  assert.equal(engine.board[0][1].value, 1024);

  // Fill board with alternating powers of 2 so no moves exist -> canMove is false
  const blocked = create2048Board(4);
  let val = 2;
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      blocked[r][c] = createTile(val);
      val *= 2;
    }
  }
  assert.equal(canMove2048(blocked), false);

  // One last move that fills the final empty cell with zero remaining merges -> gameover
  const trap = [
    [2, 4, 8, 16],
    [32, 64, 128, 256],
    [512, 1024, 2048, 64],
    [16, 32, 8, null],
  ];
  engine.board = trap.map((row) => row.map((v) => (v ? createTile(v) : null)));
  // Sliding right shifts row 3 -> [spawn(2|4), 16, 32, 8], leaving zero adjacent matches
  engine.move('right');
  assert.equal(engine.status, 'gameover');
  assert.equal(gameOverCalled, true);
});

console.log('\n=== G-Man Toilet Engine Tests ===');

test('G-Man Toilet clamps player movement within safe playfield bounds', () => {
  const topLeft = clampPlayerPosition(-100, -50);
  const bottomRight = clampPlayerPosition(999, 999);
  assert.ok(topLeft.x > 0 && topLeft.y >= 46);
  assert.ok(bottomRight.x <= 420 && bottomRight.y < 440);
});

test('G-Man Toilet eye lasers defeat Cameraman, award score, and charge Hyper Beam', () => {
  const engine = new GManToiletEngine();
  engine.enemies = [];
  const cam = createEnemy('cameraman', 1, engine.player.y - 10);
  cam.x = engine.player.x + 110;
  cam.hp = 1;
  engine.enemies.push(cam);

  const initialCharge = engine.beamCharge;
  engine.firePlayerLaser();
  for (let i = 0; i < 12; i += 1) {
    engine.update(0.04);
  }
  assert.equal(engine.defeated, 1);
  assert.ok(engine.score >= 100);
  assert.ok(engine.beamCharge > initialCharge);
});

test('Golden Plunger shield absorbs hit, Hyper Beam clears enemies, and 0 HP triggers Game Over', () => {
  let gameOverCalled = false;
  const engine = new GManToiletEngine({
    onGameOver: () => {
      gameOverCalled = true;
    },
  });

  // Shield absorbs hit without reducing HP
  engine.player.shield = true;
  engine.damagePlayer();
  assert.equal(engine.player.shield, false);
  assert.equal(engine.player.hp, 3);

  // Hyper Beam triggers at 100% and melts enemy in front of G-Man
  engine.beamCharge = 100;
  engine.enemies = [createEnemy('speakerman', 1, engine.player.y - 8)];
  engine.enemies[0].x = engine.player.x + 150;
  engine.enemies[0].hp = 1;
  assert.equal(engine.triggerHyperBeam(), true);
  assert.equal(engine.beamCharge, 0);
  for (let i = 0; i < 6; i += 1) {
    engine.update(0.04);
  }
  assert.equal(engine.defeated, 1);

  // Taking 3 unshielded hits triggers Game Over
  engine.player.invulnTimer = 0;
  engine.damagePlayer();
  engine.player.invulnTimer = 0;
  engine.damagePlayer();
  engine.player.invulnTimer = 0;
  engine.damagePlayer();
  assert.equal(engine.player.hp, 0);
  assert.equal(engine.status, 'gameover');
  assert.equal(gameOverCalled, true);
});

console.log(`\nTest Summary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) {
  process.exit(1);
}

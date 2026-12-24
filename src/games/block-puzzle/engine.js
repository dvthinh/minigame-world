/**
 * Falling Block Puzzle (Xếp Hình) real-time gravity engine & high-DPI Canvas renderer.
 */
import {
  BOARD_COLS,
  BOARD_ROWS,
  clearCompletedRows,
  createBoard,
  findCompletedRows,
  getGhostRow,
  isBoardEmpty,
  isValidPosition,
  lockPieceToBoard,
  tryRotatePiece,
} from './board.js';
import { BLOCK_COLORS, createPiece, createShuffledBag } from './shapes.js';
import {
  calculateLineClearScore,
  getDropIntervalForLevel,
  getLevelFromLines,
} from './scoring.js';

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 640;
export const CELL_SIZE = 29;
export const BOARD_X = 22;
export const BOARD_Y = 30;
export const BOARD_PIXEL_W = BOARD_COLS * CELL_SIZE; // 290
export const BOARD_PIXEL_H = BOARD_ROWS * CELL_SIZE; // 580
export const SIDE_PANEL_X = 330;
export const SIDE_PANEL_W = 128;

const LOCK_DELAY_SECONDS = 0.42;
const MAX_LOCK_RESETS = 12;

function drawRoundedTile(ctx, x, y, size, colorKey, options = {}) {
  const palette = BLOCK_COLORS[colorKey] || BLOCK_COLORS.cyan;
  const pad = options.pad ?? 1.8;
  const radius = options.radius ?? Math.max(4, size * 0.2);
  const alpha = options.alpha ?? 1;
  const scale = options.scale ?? 1;

  const inner = size - pad * 2;
  const cx = x + size / 2;
  const cy = y + size / 2;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  if (scale !== 1) ctx.scale(scale, scale);

  const left = -inner / 2;
  const top = -inner / 2;

  const grad = ctx.createLinearGradient(left, top, left + inner, top + inner);
  grad.addColorStop(0, palette.light);
  grad.addColorStop(0.28, palette.fill);
  grad.addColorStop(1, palette.dark);

  ctx.beginPath();
  ctx.roundRect(left, top, inner, inner, radius);
  ctx.fillStyle = grad;
  ctx.fill();

  // Top gloss sheen
  ctx.beginPath();
  ctx.roundRect(left + 1.5, top + 1.5, inner - 3, inner * 0.34, Math.max(2, radius - 2));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fill();

  // Crisp border
  ctx.beginPath();
  ctx.roundRect(left, top, inner, inner, radius);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawGhostTile(ctx, x, y, size, colorKey) {
  const palette = BLOCK_COLORS[colorKey] || BLOCK_COLORS.cyan;
  const pad = 2.5;
  const inner = size - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, inner, inner, 5);
  ctx.fillStyle = palette.glow;
  ctx.globalAlpha = 0.22;
  ctx.fill();
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = palette.light;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();
}

function drawMiniPiece(ctx, pieceType, centerX, centerY, cellSize = 18, alpha = 1) {
  if (!pieceType) return;
  const piece = createPiece(pieceType);
  const m = piece.matrix;

  let minR = m.length;
  let maxR = -1;
  let minC = m[0].length;
  let maxC = -1;

  for (let r = 0; r < m.length; r += 1) {
    for (let c = 0; c < m[r].length; c += 1) {
      if (m[r][c]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  const w = (maxC - minC + 1) * cellSize;
  const h = (maxR - minR + 1) * cellSize;
  const ox = centerX - w / 2;
  const oy = centerY - h / 2;

  for (let r = minR; r <= maxR; r += 1) {
    for (let c = minC; c <= maxC; c += 1) {
      if (m[r][c]) {
        drawRoundedTile(
          ctx,
          ox + (c - minC) * cellSize,
          oy + (r - minR) * cellSize,
          cellSize,
          piece.color,
          { pad: 1.2, radius: 4, alpha }
        );
      }
    }
  }
}

export class BlockPuzzleEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.reset();
  }

  reset() {
    this.board = createBoard(BOARD_ROWS, BOARD_COLS);
    this.bag = [];
    this.queue = [];
    this.fillQueue();

    this.activePiece = null;
    this.holdType = null;
    this.canHold = true;

    this.score = 0;
    this.linesClearedTotal = 0;
    this.level = 1;
    this.combo = 0;
    this.piecesPlaced = 0;
    this.status = 'playing'; // 'playing' | 'paused' | 'gameover'

    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.time = 0;
    this.shakeTime = 0;

    this.particles = [];
    this.lineFlashes = [];
    this.floatingTexts = [];

    this.spawnNextPiece();
    this.emitState();
  }

  fillQueue() {
    while (this.queue.length < 5) {
      if (this.bag.length === 0) {
        this.bag = createShuffledBag();
      }
      this.queue.push(this.bag.shift());
    }
  }

  spawnPieceByType(type) {
    const piece = createPiece(type);
    const width = piece.matrix[0].length;
    const startCol = Math.floor((BOARD_COLS - width) / 2);
    // Start I-piece at row -1 so its horizontal bar enters cleanly at row 0
    const startRow = piece.type === 'I' ? -1 : 0;

    piece.row = startRow;
    piece.col = startCol;

    if (!isValidPosition(this.board, piece.matrix, piece.row, piece.col)) {
      // Try one row higher before declaring top-out
      if (isValidPosition(this.board, piece.matrix, piece.row - 1, piece.col)) {
        piece.row -= 1;
      } else {
        this.activePiece = piece;
        this.triggerGameOver();
        return false;
      }
    }

    this.activePiece = piece;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    return true;
  }

  spawnNextPiece() {
    this.fillQueue();
    const nextType = this.queue.shift();
    this.fillQueue();
    this.canHold = true;
    return this.spawnPieceByType(nextType);
  }

  setStatus(status) {
    this.status = status;
    this.emitState();
  }

  togglePause() {
    if (this.status === 'playing') {
      this.setStatus('paused');
    } else if (this.status === 'paused') {
      this.setStatus('playing');
    }
  }

  isPieceGrounded() {
    if (!this.activePiece) return false;
    return !isValidPosition(
      this.board,
      this.activePiece.matrix,
      this.activePiece.row + 1,
      this.activePiece.col
    );
  }

  resetLockDelayIfNeeded() {
    if (this.isPieceGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets += 1;
    }
  }

  moveHorizontal(deltaCol) {
    if (this.status !== 'playing' || !this.activePiece) return false;
    const nextCol = this.activePiece.col + deltaCol;
    if (isValidPosition(this.board, this.activePiece.matrix, this.activePiece.row, nextCol)) {
      this.activePiece.col = nextCol;
      this.resetLockDelayIfNeeded();
      this.callbacks.onSound?.('pickup');
      return true;
    }
    return false;
  }

  rotate(direction = 1) {
    if (this.status !== 'playing' || !this.activePiece) return false;
    const res = tryRotatePiece(this.board, this.activePiece, direction);
    if (res.rotated) {
      this.activePiece.matrix = res.matrix;
      this.activePiece.row = res.row;
      this.activePiece.col = res.col;
      this.activePiece.rotation = (this.activePiece.rotation + (direction >= 0 ? 1 : 3)) % 4;
      this.resetLockDelayIfNeeded();
      this.callbacks.onSound?.('pickup');
      return true;
    }
    return false;
  }

  softDrop() {
    if (this.status !== 'playing' || !this.activePiece) return false;
    if (isValidPosition(this.board, this.activePiece.matrix, this.activePiece.row + 1, this.activePiece.col)) {
      this.activePiece.row += 1;
      this.score += 1;
      this.dropTimer = 0;
      this.emitState();
      return true;
    }
    // Already grounded: lock promptly when pressing down
    this.lockCurrentPiece();
    return false;
  }

  hardDrop() {
    if (this.status !== 'playing' || !this.activePiece) return 0;
    const ghostRow = getGhostRow(this.board, this.activePiece);
    const distance = Math.max(0, ghostRow - this.activePiece.row);
    this.activePiece.row = ghostRow;
    this.score += distance * 2;
    this.shakeTime = distance > 3 ? 0.1 : 0;
    this.lockCurrentPiece();
    return distance;
  }

  holdPiece() {
    if (this.status !== 'playing' || !this.activePiece || !this.canHold) return false;
    const currentType = this.activePiece.type;
    this.canHold = false;
    this.callbacks.onSound?.('pickup');

    if (this.holdType) {
      const swapType = this.holdType;
      this.holdType = currentType;
      this.spawnPieceByType(swapType);
    } else {
      this.holdType = currentType;
      this.fillQueue();
      const nextType = this.queue.shift();
      this.fillQueue();
      this.spawnPieceByType(nextType);
    }

    this.emitState();
    return true;
  }

  lockCurrentPiece() {
    if (!this.activePiece) return;
    const piece = this.activePiece;
    lockPieceToBoard(this.board, piece);
    this.piecesPlaced += 1;

    const fullRows = findCompletedRows(this.board);
    const linesCleared = fullRows.length;

    if (linesCleared > 0) {
      this.combo += 1;
      this.linesClearedTotal += linesCleared;
      const clearedCells = clearCompletedRows(this.board, fullRows);
      const allClear = isBoardEmpty(this.board);

      const breakdown = calculateLineClearScore({
        linesCleared,
        level: this.level,
        combo: this.combo,
        allClear,
      });

      this.score += breakdown.total;
      const nextLevel = getLevelFromLines(this.linesClearedTotal);
      const leveledUp = nextLevel > this.level;
      this.level = nextLevel;

      for (const r of fullRows) {
        this.lineFlashes.push({ row: r, life: 0.34, maxLife: 0.34 });
      }
      for (const cell of clearedCells) {
        this.spawnClearParticles(cell.row, cell.col, cell.color);
      }

      const avgRow = fullRows.reduce((s, r) => s + r, 0) / fullRows.length;
      const cy = BOARD_Y + avgRow * CELL_SIZE;
      const cx = BOARD_X + BOARD_PIXEL_W / 2;

      const labels = { 1: 'SINGLE', 2: 'DOUBLE!', 3: 'TRIPLE!', 4: 'QUAD CLEAR!' };
      this.addFloatingText(cx, cy, `+${breakdown.total}`, '#fde047', 22);
      if (linesCleared >= 2) {
        this.addFloatingText(cx, cy - 26, labels[linesCleared] || `x${linesCleared}!`, '#38bdf8', 17);
      }
      if (this.combo >= 2) {
        this.addFloatingText(cx, cy + 24, `COMBO x${this.combo}!`, '#34d399', 15);
      }
      if (leveledUp) {
        this.addFloatingText(cx, BOARD_Y + 140, `LEVEL ${this.level}!`, '#c084fc', 22);
      }

      this.callbacks.onSound?.('clear', linesCleared, this.combo);
    } else {
      this.combo = 0;
      this.callbacks.onSound?.('place');
    }

    this.activePiece = null;
    this.spawnNextPiece();
    this.emitState();
  }

  triggerGameOver() {
    this.status = 'gameover';
    this.callbacks.onSound?.('gameover');
    this.callbacks.onGameOver?.(this.score);
    this.emitState();
  }

  spawnClearParticles(row, col, colorKey) {
    const palette = BLOCK_COLORS[colorKey] || BLOCK_COLORS.amber;
    const cx = BOARD_X + col * CELL_SIZE + CELL_SIZE / 2;
    const cy = BOARD_Y + row * CELL_SIZE + CELL_SIZE / 2;

    for (let i = 0; i < 5; i += 1) {
      const angle = (Math.PI * 2 * i) / 5 + Math.random() * 0.5;
      const speed = 50 + Math.random() * 135;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        size: 3.5 + Math.random() * 4,
        color: i % 2 === 0 ? palette.light : palette.fill,
        life: 0.36 + Math.random() * 0.2,
        maxLife: 0.56,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  }

  addFloatingText(x, y, text, color = '#fde047', size = 20) {
    const clampedY = Math.max(BOARD_Y + 40, Math.min(BOARD_Y + BOARD_PIXEL_H - 30, y));
    this.floatingTexts.push({
      x,
      y: clampedY,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  update(dt) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.time += safeDt;

    if (this.status !== 'playing') return;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - safeDt);
    }

    // Smooth pop-scale settle on locked tiles
    for (let r = 0; r < BOARD_ROWS; r += 1) {
      for (let c = 0; c < BOARD_COLS; c += 1) {
        const cell = this.board[r][c];
        if (cell && cell.popScale !== 1) {
          cell.popScale += (1 - cell.popScale) * Math.min(1, safeDt * 16);
          if (Math.abs(1 - cell.popScale) < 0.005) cell.popScale = 1;
        }
      }
    }

    // Automatic gravity drop & lock delay
    if (this.activePiece) {
      const dropInterval = getDropIntervalForLevel(this.level);

      if (this.isPieceGrounded()) {
        this.lockTimer += safeDt;
        if (this.lockTimer >= LOCK_DELAY_SECONDS) {
          this.lockCurrentPiece();
        }
      } else {
        this.lockTimer = 0;
        this.dropTimer += safeDt;
        while (this.dropTimer >= dropInterval && this.activePiece && this.status === 'playing') {
          this.dropTimer -= dropInterval;
          if (
            isValidPosition(
              this.board,
              this.activePiece.matrix,
              this.activePiece.row + 1,
              this.activePiece.col
            )
          ) {
            this.activePiece.row += 1;
          } else {
            break;
          }
        }
      }
    }

    // Line flash animations
    for (let i = this.lineFlashes.length - 1; i >= 0; i -= 1) {
      this.lineFlashes[i].life -= safeDt;
      if (this.lineFlashes[i].life <= 0) {
        this.lineFlashes.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= safeDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 320 * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.rot += p.vrot * safeDt;
    }

    // Floating callouts
    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= safeDt;
      ft.y -= 42 * safeDt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  render(ctx, options = {}) {
    const showHints = options.showPlacementHints !== false;

    ctx.save();

    if (this.shakeTime > 0) {
      const mag = (this.shakeTime / 0.1) * 3;
      ctx.translate(0, Math.sin(this.time * 90) * mag);
    }

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bg.addColorStop(0, '#0e1528');
    bg.addColorStop(1, '#090d1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Main Playfield Frame
    ctx.beginPath();
    ctx.roundRect(BOARD_X - 7, BOARD_Y - 7, BOARD_PIXEL_W + 14, BOARD_PIXEL_H + 14, 14);
    ctx.fillStyle = '#111a33';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Draw 10x20 grid cells & settled blocks
    for (let r = 0; r < BOARD_ROWS; r += 1) {
      for (let c = 0; c < BOARD_COLS; c += 1) {
        const cx = BOARD_X + c * CELL_SIZE;
        const cy = BOARD_Y + r * CELL_SIZE;

        ctx.beginPath();
        ctx.roundRect(cx + 1.5, cy + 1.5, CELL_SIZE - 3, CELL_SIZE - 3, 4);
        ctx.fillStyle = (r + c) % 2 === 0 ? '#18223d' : '#151f38';
        ctx.fill();

        const cell = this.board[r][c];
        if (cell) {
          drawRoundedTile(ctx, cx, cy, CELL_SIZE, cell.color, {
            scale: cell.popScale,
          });
        }
      }
    }

    // Active falling piece + ghost preview
    if (this.activePiece) {
      const { matrix, row, col, color } = this.activePiece;

      if (showHints && this.status !== 'gameover') {
        const ghostRow = getGhostRow(this.board, this.activePiece);
        if (ghostRow > row) {
          for (let r = 0; r < matrix.length; r += 1) {
            for (let c = 0; c < matrix[r].length; c += 1) {
              if (!matrix[r][c]) continue;
              const gr = ghostRow + r;
              const gc = col + c;
              if (gr >= 0 && gr < BOARD_ROWS && gc >= 0 && gc < BOARD_COLS) {
                drawGhostTile(ctx, BOARD_X + gc * CELL_SIZE, BOARD_Y + gr * CELL_SIZE, CELL_SIZE, color);
              }
            }
          }
        }
      }

      for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
          if (!matrix[r][c]) continue;
          const br = row + r;
          const bc = col + c;
          if (br >= 0 && br < BOARD_ROWS && bc >= 0 && bc < BOARD_COLS) {
            drawRoundedTile(ctx, BOARD_X + bc * CELL_SIZE, BOARD_Y + br * CELL_SIZE, CELL_SIZE, color);
          }
        }
      }
    }

    // Line-clear sweep flashes
    for (const flash of this.lineFlashes) {
      const alpha = (flash.life / flash.maxLife) * 0.72;
      ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
      ctx.beginPath();
      ctx.roundRect(BOARD_X, BOARD_Y + flash.row * CELL_SIZE, BOARD_PIXEL_W, CELL_SIZE, 6);
      ctx.fill();
    }

    // Right Side Panel: HOLD
    ctx.beginPath();
    ctx.roundRect(SIDE_PANEL_X, BOARD_Y, SIDE_PANEL_W, 112, 14);
    ctx.fillStyle = 'rgba(17, 26, 51, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLD (C)', SIDE_PANEL_X + SIDE_PANEL_W / 2, BOARD_Y + 22);

    if (this.holdType) {
      drawMiniPiece(
        ctx,
        this.holdType,
        SIDE_PANEL_X + SIDE_PANEL_W / 2,
        BOARD_Y + 68,
        19,
        this.canHold ? 1 : 0.42
      );
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Empty', SIDE_PANEL_X + SIDE_PANEL_W / 2, BOARD_Y + 68);
    }

    // Right Side Panel: NEXT 3 PIECES
    const nextBoxY = BOARD_Y + 128;
    ctx.beginPath();
    ctx.roundRect(SIDE_PANEL_X, nextBoxY, SIDE_PANEL_W, 270, 14);
    ctx.fillStyle = 'rgba(17, 26, 51, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#a5b4fc';
    ctx.font = '700 11px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT', SIDE_PANEL_X + SIDE_PANEL_W / 2, nextBoxY + 22);

    for (let i = 0; i < 3; i += 1) {
      const pieceType = this.queue[i];
      const py = nextBoxY + 66 + i * 78;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.beginPath();
        ctx.moveTo(SIDE_PANEL_X + 18, py - 39);
        ctx.lineTo(SIDE_PANEL_X + SIDE_PANEL_W - 18, py - 39);
        ctx.stroke();
      }
      drawMiniPiece(ctx, pieceType, SIDE_PANEL_X + SIDE_PANEL_W / 2, py, i === 0 ? 20 : 16, i === 0 ? 1 : 0.78);
    }

    // Right Side Panel: LEVEL & PROGRESS
    const statsBoxY = nextBoxY + 286;
    ctx.beginPath();
    ctx.roundRect(SIDE_PANEL_X, statsBoxY, SIDE_PANEL_W, 166, 14);
    ctx.fillStyle = 'rgba(17, 26, 51, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL', SIDE_PANEL_X + SIDE_PANEL_W / 2, statsBoxY + 26);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 30px "Outfit", sans-serif';
    ctx.fillText(`${this.level}`, SIDE_PANEL_X + SIDE_PANEL_W / 2, statsBoxY + 62);

    // Progress bar to next level (10 lines per level)
    const linesIntoLevel = this.linesClearedTotal % 10;
    const barW = SIDE_PANEL_W - 28;
    const barX = SIDE_PANEL_X + 14;
    const barY = statsBoxY + 84;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 8, 4);
    ctx.fill();

    const fillW = Math.max(0, (linesIntoLevel / 10) * barW);
    if (fillW > 0) {
      const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      barGrad.addColorStop(0, '#6366f1');
      barGrad.addColorStop(1, '#22d3ee');
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(barX, barY, fillW, 8, 4);
      ctx.fill();
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${linesIntoLevel}/10 to LVL ${this.level + 1}`, SIDE_PANEL_X + SIDE_PANEL_W / 2, barY + 24);

    // Quick arrow legend inside panel
    ctx.fillStyle = '#64748b';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('↑ Rotate • ← → Move', SIDE_PANEL_X + SIDE_PANEL_W / 2, statsBoxY + 136);
    ctx.fillText('↓ Fast • Space Drop', SIDE_PANEL_X + SIDE_PANEL_W / 2, statsBoxY + 152);

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.roundRect(-p.size / 2, -p.size / 2, p.size, p.size, 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score texts
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${ft.size}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(9, 13, 26, 0.88)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  getSnapshot() {
    return {
      score: this.score,
      linesCleared: this.linesClearedTotal,
      level: this.level,
      streak: this.combo,
      piecesPlaced: this.piecesPlaced,
      status: this.status,
    };
  }

  emitState() {
    this.callbacks.onStateChange?.(this.getSnapshot());
  }
}

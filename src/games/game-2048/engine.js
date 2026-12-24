/**
 * 2048 HTML5 Canvas engine with smooth sliding animations, merge pops, undo, and 2048 victory celebration.
 */
import {
  GRID_SIZE,
  canMove,
  cloneBoard,
  createEmptyBoard,
  getMaxTile,
  moveBoard,
  spawnRandomTile,
} from './board.js';
import {
  TARGET_TILE,
  getMergeComboIntensity,
  getTileFontSize,
  getTileStyle,
} from './scoring.js';

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 480;
export const BOARD_PAD = 18;
export const CELL_GAP = 12;
export const CELL_SIZE = (CANVAS_WIDTH - BOARD_PAD * 2 - CELL_GAP * (GRID_SIZE - 1)) / GRID_SIZE; // 102px

const SLIDE_DURATION = 0.115; // seconds
const POP_DURATION = 0.16;

function cellToPixel(row, col) {
  return {
    x: BOARD_PAD + col * (CELL_SIZE + CELL_GAP),
    y: BOARD_PAD + row * (CELL_SIZE + CELL_GAP),
  };
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
}

function drawTile(ctx, x, y, value, scale = 1, alpha = 1) {
  const style = getTileStyle(value);
  const cx = x + CELL_SIZE / 2;
  const cy = y + CELL_SIZE / 2;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  if (scale !== 1) ctx.scale(scale, scale);

  const half = CELL_SIZE / 2;

  if (style.glow) {
    ctx.shadowColor = style.glow;
    ctx.shadowBlur = value >= 2048 ? 22 : 12;
  }

  const grad = ctx.createLinearGradient(-half, -half, half, half);
  grad.addColorStop(0, style.light);
  grad.addColorStop(0.32, style.bg);
  grad.addColorStop(1, style.bg);

  ctx.beginPath();
  ctx.roundRect(-half, -half, CELL_SIZE, CELL_SIZE, 14);
  ctx.fillStyle = grad;
  ctx.fill();

  // Disable shadow before inner sheen & text
  ctx.shadowBlur = 0;

  // Gloss top sheen
  ctx.beginPath();
  ctx.roundRect(-half + 3, -half + 3, CELL_SIZE - 6, CELL_SIZE * 0.34, 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();

  // Crisp subtle border
  ctx.beginPath();
  ctx.roundRect(-half, -half, CELL_SIZE, CELL_SIZE, 14);
  ctx.strokeStyle = value >= 2048 ? 'rgba(254, 240, 138, 0.9)' : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = value >= 2048 ? 2.2 : 1.2;
  ctx.stroke();

  // Tile number
  const fontSize = getTileFontSize(value);
  ctx.fillStyle = style.text;
  ctx.font = `800 ${fontSize}px "Outfit", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), 0, 1);

  ctx.restore();
}

export class Game2048Engine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.reset();
  }

  reset() {
    this.board = createEmptyBoard(GRID_SIZE);
    this.score = 0;
    this.moves = 0;
    this.maxTile = 0;
    this.status = 'playing'; // 'playing' | 'paused' | 'gameover'
    this.won2048 = false;
    this.showingWinBanner = false;
    this.previousState = null;

    this.slideAnim = null; // { elapsed, duration, items }
    this.popAnims = new Map(); // tileId -> { elapsed, duration, kind: 'spawn' | 'merge' }
    this.particles = [];
    this.floatingTexts = [];
    this.time = 0;

    const first = spawnRandomTile(this.board, 2);
    const second = spawnRandomTile(this.board);
    if (first) this.popAnims.set(first.tile.id, { elapsed: 0, duration: POP_DURATION, kind: 'spawn' });
    if (second) this.popAnims.set(second.tile.id, { elapsed: 0, duration: POP_DURATION, kind: 'spawn' });

    this.maxTile = getMaxTile(this.board);
    this.emitState();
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

  dismissWinBanner() {
    this.showingWinBanner = false;
    this.emitState();
  }

  canUndo() {
    return this.previousState !== null && this.status !== 'paused';
  }

  undo() {
    if (!this.canUndo()) return false;
    const prev = this.previousState;
    this.board = cloneBoard(prev.board);
    this.score = prev.score;
    this.moves = prev.moves;
    this.maxTile = prev.maxTile;
    this.won2048 = prev.won2048;
    this.showingWinBanner = false;
    this.status = 'playing';
    this.previousState = null;
    this.slideAnim = null;
    this.popAnims.clear();

    this.callbacks.onSound?.('pickup');
    this.emitState();
    return true;
  }

  move(direction) {
    if (this.status !== 'playing' || this.showingWinBanner) return false;

    const snapshotBefore = {
      board: cloneBoard(this.board),
      score: this.score,
      moves: this.moves,
      maxTile: this.maxTile,
      won2048: this.won2048,
    };

    const result = moveBoard(this.board, direction);
    if (!result.moved) {
      return false;
    }

    this.previousState = snapshotBefore;
    this.board = result.board;
    this.score += result.scoreGained;
    this.moves += 1;

    // Sliding animation items
    this.slideAnim = {
      elapsed: 0,
      duration: SLIDE_DURATION,
      items: result.animations,
    };

    this.popAnims.clear();
    for (const mg of result.merges) {
      this.popAnims.set(mg.id, { elapsed: 0, duration: POP_DURATION, kind: 'merge' });
      const pos = cellToPixel(mg.row, mg.col);
      this.spawnMergeParticles(pos.x + CELL_SIZE / 2, pos.y + CELL_SIZE / 2, mg.value);
      if (mg.value >= 16) {
        this.addFloatingText(
          pos.x + CELL_SIZE / 2,
          pos.y + CELL_SIZE / 2 - 12,
          `+${mg.value}`,
          mg.value >= 2048 ? '#fde047' : '#e2e8f0',
          mg.value >= 256 ? 22 : 17
        );
      }
    }

    const spawned = spawnRandomTile(this.board);
    if (spawned) {
      this.popAnims.set(spawned.tile.id, {
        elapsed: 0,
        duration: POP_DURATION,
        kind: 'spawn',
      });
    }

    this.maxTile = getMaxTile(this.board);

    // Sound effects
    if (result.merges.length > 0) {
      const intensity = getMergeComboIntensity(result.merges);
      this.callbacks.onSound?.('clear', Math.min(4, result.merges.length), intensity);
    } else {
      this.callbacks.onSound?.('place');
    }

    // Celebrate first time reaching 2048 (player can keep going!)
    if (!this.won2048 && this.maxTile >= TARGET_TILE) {
      this.won2048 = true;
      this.showingWinBanner = true;
      this.addFloatingText(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '2048 REACHED!', '#fde047', 30);
    }

    if (!canMove(this.board)) {
      this.status = 'gameover';
      this.showingWinBanner = false;
      this.callbacks.onSound?.('gameover');
      this.callbacks.onGameOver?.(this.score);
    }

    this.emitState();
    return true;
  }

  spawnMergeParticles(cx, cy, value) {
    const style = getTileStyle(value);
    const count = value >= 512 ? 12 : 7;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 60 + Math.random() * 140;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3.5 + Math.random() * 4,
        color: i % 2 === 0 ? style.light : style.bg,
        life: 0.34 + Math.random() * 0.2,
        maxLife: 0.54,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
  }

  addFloatingText(x, y, text, color = '#fde047', size = 20) {
    this.floatingTexts.push({
      x: Math.max(60, Math.min(CANVAS_WIDTH - 60, x)),
      y: Math.max(45, Math.min(CANVAS_HEIGHT - 45, y)),
      text,
      color,
      size,
      life: 0.8,
      maxLife: 0.8,
    });
  }

  update(dt) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.time += safeDt;

    if (this.status === 'paused') return;

    if (this.slideAnim) {
      this.slideAnim.elapsed += safeDt;
      if (this.slideAnim.elapsed >= this.slideAnim.duration) {
        this.slideAnim = null;
      }
    }

    for (const [id, anim] of this.popAnims.entries()) {
      anim.elapsed += safeDt;
      if (anim.elapsed >= anim.duration) {
        this.popAnims.delete(id);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= safeDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rot += p.vrot * safeDt;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= safeDt;
      ft.y -= 36 * safeDt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();

    // Board plate background
    const bg = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    bg.addColorStop(0, '#111a33');
    bg.addColorStop(1, '#0b1122');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle 4x4 empty slots
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        const pos = cellToPixel(r, c);
        ctx.beginPath();
        ctx.roundRect(pos.x, pos.y, CELL_SIZE, CELL_SIZE, 14);
        ctx.fillStyle = '#182341';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // If sliding animation is active, draw interpolated sliding tiles first
    if (this.slideAnim) {
      const t = easeOutCubic(this.slideAnim.elapsed / this.slideAnim.duration);
      for (const item of this.slideAnim.items) {
        const from = cellToPixel(item.fromRow, item.fromCol);
        const to = cellToPixel(item.toRow, item.toCol);
        const x = from.x + (to.x - from.x) * t;
        const y = from.y + (to.y - from.y) * t;
        drawTile(ctx, x, y, item.value, 1, 1);
      }
    } else {
      // Draw resting tiles with spawn/merge pop scales
      for (let r = 0; r < GRID_SIZE; r += 1) {
        for (let c = 0; c < GRID_SIZE; c += 1) {
          const tile = this.board[r][c];
          if (!tile) continue;
          const pos = cellToPixel(r, c);
          const anim = this.popAnims.get(tile.id);
          let scale = 1;
          let alpha = 1;

          if (anim) {
            const p = Math.min(1, anim.elapsed / anim.duration);
            if (anim.kind === 'spawn') {
              scale = 0.25 + 0.75 * easeOutCubic(p);
              alpha = Math.min(1, p * 1.4);
            } else {
              // Merge bounce: 1 -> 1.16 -> 1
              scale = 1 + Math.sin(p * Math.PI) * 0.16;
            }
          }

          drawTile(ctx, pos.x, pos.y, tile.value, scale, alpha);
        }
      }
    }

    // Merge burst particles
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

    // Floating score popups
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${ft.size}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(9, 13, 26, 0.85)';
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
      moves: this.moves,
      maxTile: this.maxTile,
      status: this.status,
      canUndo: this.canUndo(),
      showingWinBanner: this.showingWinBanner,
    };
  }

  emitState() {
    this.callbacks.onStateChange?.(this.getSnapshot());
  }
}

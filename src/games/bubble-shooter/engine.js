/**
 * Bubble Shooter core state & simulation engine (framework-agnostic).
 */
import {
  BUBBLE_RADIUS,
  DANGER_Y,
  LAUNCHER_X,
  LAUNCHER_Y,
  MAX_ROWS,
  advanceProjectile,
  clampAimAngle,
  computeTrajectory,
  findSnapCell,
  getColsForRow,
  getNeighbors,
  gridToPixel,
} from './collision.js';
import {
  calculateMatchScore,
  getColorCountForLevel,
  getLevelFromScore,
  getMissLimitForLevel,
} from './scoring.js';

export const EGG_PALETTE = [
  { id: 0, name: 'Ruby', fill: '#f43f5e', light: '#fda4af', dark: '#9f1239', pattern: 'spots' },
  { id: 1, name: 'Sky', fill: '#0ea5e9', light: '#7dd3fc', dark: '#075985', pattern: 'stripes' },
  { id: 2, name: 'Emerald', fill: '#10b981', light: '#6ee7b7', dark: '#065f46', pattern: 'dots' },
  { id: 3, name: 'Gold', fill: '#f59e0b', light: '#fde68a', dark: '#92400e', pattern: 'zigzag' },
  { id: 4, name: 'Violet', fill: '#8b5cf6', light: '#c4b5fd', dark: '#4c1d95', pattern: 'stars' },
  { id: 5, name: 'Coral', fill: '#f97316', light: '#fdba74', dark: '#9a3412', pattern: 'rings' },
];

export const SHOT_SPEED = 940;

export function createEmptyRow(rowIndex, rowParity) {
  return new Array(getColsForRow(rowIndex, rowParity)).fill(null);
}

export function findColorCluster(grid, startRow, startCol, rowParity) {
  const startCell = grid[startRow]?.[startCol];
  if (!startCell) return [];
  const targetColor = startCell.colorId;
  const visited = new Set([`${startRow},${startCol}`]);
  const queue = [{ row: startRow, col: startCol }];
  const cluster = [];

  while (queue.length > 0) {
    const curr = queue.shift();
    cluster.push(curr);

    const neighbors = getNeighbors(curr.row, curr.col, rowParity, grid.length);
    for (const n of neighbors) {
      const key = `${n.row},${n.col}`;
      if (visited.has(key)) continue;
      const cell = grid[n.row]?.[n.col];
      if (cell && cell.colorId === targetColor) {
        visited.add(key);
        queue.push(n);
      }
    }
  }

  return cluster;
}

export function findFloatingBubbles(grid, rowParity) {
  const anchored = new Set();
  const queue = [];

  if (grid[0]) {
    for (let c = 0; c < grid[0].length; c += 1) {
      if (grid[0][c]) {
        const key = `0,${c}`;
        anchored.add(key);
        queue.push({ row: 0, col: c });
      }
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift();
    const neighbors = getNeighbors(curr.row, curr.col, rowParity, grid.length);
    for (const n of neighbors) {
      const key = `${n.row},${n.col}`;
      if (anchored.has(key)) continue;
      if (grid[n.row]?.[n.col]) {
        anchored.add(key);
        queue.push(n);
      }
    }
  }

  const floating = [];
  for (let r = 0; r < grid.length; r += 1) {
    const rowArr = grid[r];
    if (!rowArr) continue;
    for (let c = 0; c < rowArr.length; c += 1) {
      if (rowArr[c] && !anchored.has(`${r},${c}`)) {
        floating.push({ row: r, col: c, bubble: rowArr[c] });
      }
    }
  }

  return floating;
}

export function getActiveColors(grid) {
  const set = new Set();
  for (let r = 0; r < grid.length; r += 1) {
    const rowArr = grid[r];
    if (!rowArr) continue;
    for (let c = 0; c < rowArr.length; c += 1) {
      if (rowArr[c]) set.add(rowArr[c].colorId);
    }
  }
  return Array.from(set);
}

export function hasDangerLineBreach(grid, rowParity) {
  for (let r = 0; r < grid.length; r += 1) {
    const rowArr = grid[r];
    if (!rowArr) continue;
    for (let c = 0; c < rowArr.length; c += 1) {
      if (rowArr[c]) {
        const { y } = gridToPixel(r, c, rowParity);
        if (y + BUBBLE_RADIUS >= DANGER_Y) {
          return true;
        }
      }
    }
  }
  return false;
}

export class BubbleShooterEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.reset();
  }

  reset() {
    this.rowParity = 0;
    this.grid = [];
    this.score = 0;
    this.level = 1;
    this.combo = 0;
    this.shotsFired = 0;
    this.bubblesPopped = 0;
    this.missLimit = getMissLimitForLevel(1);
    this.missesLeft = this.missLimit;
    this.aimAngle = -Math.PI / 2;
    this.projectile = null;
    this.fallingBubbles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shakeTime = 0;
    this.status = 'playing'; // 'playing' | 'paused' | 'gameover'
    this.time = 0;

    // Build initial 5 rows of eggs with slight clustering for fun matches
    const initialRows = 5;
    for (let r = 0; r < MAX_ROWS; r += 1) {
      const row = createEmptyRow(r, this.rowParity);
      if (r < initialRows) {
        const colorCount = getColorCountForLevel(1);
        for (let c = 0; c < row.length; c += 1) {
          // 35% chance to match left neighbor for engaging openings
          const prev = c > 0 ? row[c - 1]?.colorId : null;
          const colorId =
            prev !== null && Math.random() < 0.35
              ? prev
              : Math.floor(Math.random() * colorCount);
          row[c] = { colorId, scale: 1, wobble: 0 };
        }
      }
      this.grid.push(row);
    }

    this.currentBubble = this.pickNextBubbleColor();
    this.nextBubble = this.pickNextBubbleColor();
    this.trajectory = computeTrajectory(LAUNCHER_X, LAUNCHER_Y, this.aimAngle, this.grid, this.rowParity);
    this.emitState();
  }

  pickNextBubbleColor() {
    const active = getActiveColors(this.grid);
    if (active.length > 0) {
      return active[Math.floor(Math.random() * active.length)];
    }
    const maxColors = getColorCountForLevel(this.level);
    return Math.floor(Math.random() * maxColors);
  }

  setStatus(status) {
    this.status = status;
    this.emitState();
  }

  togglePause() {
    if (this.status === 'playing') {
      this.status = 'paused';
      this.emitState();
    } else if (this.status === 'paused') {
      this.status = 'playing';
      this.emitState();
    }
  }

  setAimFromPoint(px, py) {
    if (this.status !== 'playing') return;
    const angle = Math.atan2(py - LAUNCHER_Y, px - LAUNCHER_X);
    this.aimAngle = clampAimAngle(angle);
    this.trajectory = computeTrajectory(LAUNCHER_X, LAUNCHER_Y, this.aimAngle, this.grid, this.rowParity);
  }

  adjustAim(deltaRadians) {
    if (this.status !== 'playing') return;
    this.aimAngle = clampAimAngle(this.aimAngle + deltaRadians);
    this.trajectory = computeTrajectory(LAUNCHER_X, LAUNCHER_Y, this.aimAngle, this.grid, this.rowParity);
  }

  swapBubbles() {
    if (this.status !== 'playing' || this.projectile) return;
    const temp = this.currentBubble;
    this.currentBubble = this.nextBubble;
    this.nextBubble = temp;
    this.callbacks.onSound?.('pickup');
  }

  shoot() {
    if (this.status !== 'playing' || this.projectile) return false;

    const vx = Math.cos(this.aimAngle) * SHOT_SPEED;
    const vy = Math.sin(this.aimAngle) * SHOT_SPEED;

    this.projectile = {
      x: LAUNCHER_X + Math.cos(this.aimAngle) * 24,
      y: LAUNCHER_Y + Math.sin(this.aimAngle) * 24,
      vx,
      vy,
      colorId: this.currentBubble,
    };

    this.shotsFired += 1;
    this.currentBubble = this.nextBubble;
    this.nextBubble = this.pickNextBubbleColor();
    this.callbacks.onSound?.('shoot');
    this.emitState();
    return true;
  }

  spawnPopParticles(x, y, colorId, count = 10) {
    const palette = EGG_PALETTE[colorId] || EGG_PALETTE[0];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 3 + Math.random() * 4.5,
        color: i % 3 === 0 ? palette.light : palette.fill,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        kind: i % 2 === 0 ? 'shard' : 'spark',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  addFloatingText(x, y, text, color = '#fde68a', size = 18) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  pushNewTopRow() {
    this.rowParity = (this.rowParity + 1) % 2;
    const colorCount = getColorCountForLevel(this.level);
    const cols = getColsForRow(0, this.rowParity);
    const newRow = new Array(cols).fill(null);

    for (let c = 0; c < cols; c += 1) {
      const prev = c > 0 ? newRow[c - 1]?.colorId : null;
      const colorId =
        prev !== null && Math.random() < 0.3
          ? prev
          : Math.floor(Math.random() * colorCount);
      newRow[c] = { colorId, scale: 0.85, wobble: 0.25 };
    }

    this.grid.unshift(newRow);
    if (this.grid.length > MAX_ROWS) {
      this.grid.pop();
    }

    this.shakeTime = 0.22;
    this.callbacks.onSound?.('rowAdd');
  }

  spawnFreshWave() {
    this.rowParity = 0;
    this.grid = [];
    const colorCount = getColorCountForLevel(this.level);
    const rowsToFill = Math.min(6, 4 + Math.floor(this.level / 2));
    for (let r = 0; r < MAX_ROWS; r += 1) {
      const row = createEmptyRow(r, this.rowParity);
      if (r < rowsToFill) {
        for (let c = 0; c < row.length; c += 1) {
          row[c] = { colorId: Math.floor(Math.random() * colorCount), scale: 0.7, wobble: 0.2 };
        }
      }
      this.grid.push(row);
    }
  }

  handleLanding(hitX, hitY, colorId, hitCell) {
    const snap = findSnapCell(hitX, hitY, this.grid, this.rowParity, hitCell);
    if (!snap) {
      this.triggerGameOver();
      return;
    }

    while (this.grid.length <= snap.row) {
      this.grid.push(createEmptyRow(this.grid.length, this.rowParity));
    }

    this.grid[snap.row][snap.col] = {
      colorId,
      scale: 1.24,
      wobble: 0.35,
    };

    // Subtle wobble ripple on immediate neighbors
    const neighbors = getNeighbors(snap.row, snap.col, this.rowParity, this.grid.length);
    for (const n of neighbors) {
      const b = this.grid[n.row]?.[n.col];
      if (b) b.wobble = 0.22;
    }

    const cluster = findColorCluster(this.grid, snap.row, snap.col, this.rowParity);

    if (cluster.length >= 3) {
      this.combo += 1;

      let sumX = 0;
      let sumY = 0;
      for (const cell of cluster) {
        const pos = gridToPixel(cell.row, cell.col, this.rowParity);
        sumX += pos.x;
        sumY += pos.y;
        this.spawnPopParticles(pos.x, pos.y, colorId, 11);
        this.grid[cell.row][cell.col] = null;
      }

      const floating = findFloatingBubbles(this.grid, this.rowParity);
      for (const item of floating) {
        const pos = gridToPixel(item.row, item.col, this.rowParity);
        this.grid[item.row][item.col] = null;
        this.fallingBubbles.push({
          x: pos.x,
          y: pos.y,
          vx: (Math.random() - 0.5) * 110,
          vy: -70 - Math.random() * 60,
          colorId: item.bubble.colorId,
          rot: 0,
          vrot: (Math.random() - 0.5) * 7,
        });
      }

      const remainingColors = getActiveColors(this.grid);
      const boardCleared = remainingColors.length === 0;

      const breakdown = calculateMatchScore({
        poppedCount: cluster.length,
        droppedCount: floating.length,
        combo: this.combo,
        level: this.level,
        boardCleared,
      });

      this.score += breakdown.total;
      this.bubblesPopped += cluster.length + floating.length;

      const nextLevel = getLevelFromScore(this.score);
      if (nextLevel > this.level) {
        this.level = nextLevel;
        this.missLimit = getMissLimitForLevel(this.level);
        this.missesLeft = Math.min(this.missesLeft, this.missLimit);
      }

      const cx = sumX / cluster.length;
      const cy = sumY / cluster.length;
      this.addFloatingText(cx, cy, `+${breakdown.total}`, '#fde68a', 20);
      if (this.combo >= 2) {
        this.addFloatingText(cx, cy - 26, `COMBO x${this.combo}!`, '#38bdf8', 16);
      }
      if (floating.length > 0) {
        this.addFloatingText(cx, cy + 24, `DROP +${floating.length}!`, '#34d399', 15);
      }

      this.callbacks.onSound?.('pop', this.combo);
      if (floating.length > 0) {
        this.callbacks.onSound?.('drop', floating.length);
      }

      if (boardCleared) {
        this.addFloatingText(LAUNCHER_X, 240, 'EGGSTRA CLEAR!', '#fde047', 26);
        this.spawnFreshWave();
      }
    } else {
      // Missed match: reset combo and decrement miss counter
      this.combo = 0;
      this.missesLeft -= 1;
      this.callbacks.onSound?.('place');

      if (this.missesLeft <= 0) {
        this.missLimit = getMissLimitForLevel(this.level);
        this.missesLeft = this.missLimit;
        this.pushNewTopRow();
      }
    }

    // Ensure current/next bubbles only use active colors when board has bubbles
    const activeColors = getActiveColors(this.grid);
    if (activeColors.length > 0) {
      if (!activeColors.includes(this.currentBubble)) {
        this.currentBubble = activeColors[Math.floor(Math.random() * activeColors.length)];
      }
      if (!activeColors.includes(this.nextBubble)) {
        this.nextBubble = activeColors[Math.floor(Math.random() * activeColors.length)];
      }
    }

    if (hasDangerLineBreach(this.grid, this.rowParity)) {
      this.triggerGameOver();
      return;
    }

    this.trajectory = computeTrajectory(LAUNCHER_X, LAUNCHER_Y, this.aimAngle, this.grid, this.rowParity);
    this.emitState();
  }

  triggerGameOver() {
    this.status = 'gameover';
    this.projectile = null;
    this.callbacks.onSound?.('gameover');
    this.callbacks.onGameOver?.(this.score);
    this.emitState();
  }

  update(dt) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.time += safeDt;

    if (this.status !== 'playing') {
      return;
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - safeDt);
    }

    // Smooth bubble scale & wobble settle
    for (let r = 0; r < this.grid.length; r += 1) {
      const rowArr = this.grid[r];
      if (!rowArr) continue;
      for (let c = 0; c < rowArr.length; c += 1) {
        const b = rowArr[c];
        if (!b) continue;
        if (b.scale !== 1) {
          b.scale += (1 - b.scale) * Math.min(1, safeDt * 14);
          if (Math.abs(1 - b.scale) < 0.005) b.scale = 1;
        }
        if (b.wobble > 0) {
          b.wobble = Math.max(0, b.wobble - safeDt * 1.4);
        }
      }
    }

    // Update projectile
    if (this.projectile) {
      const result = advanceProjectile(this.projectile, safeDt, this.grid, this.rowParity);
      this.projectile.x = result.x;
      this.projectile.y = result.y;
      this.projectile.vx = result.vx;
      this.projectile.vy = result.vy;

      if (result.bounced) {
        this.callbacks.onSound?.('bounce');
      }

      if (result.hit) {
        const { x, y, colorId } = this.projectile;
        this.projectile = null;
        this.handleLanding(x, y, colorId, result.hitCell);
      }
    }

    // Update falling detached eggs
    for (let i = this.fallingBubbles.length - 1; i >= 0; i -= 1) {
      const fb = this.fallingBubbles[i];
      fb.vy += 980 * safeDt;
      fb.x += fb.vx * safeDt;
      fb.y += fb.vy * safeDt;
      fb.rot += fb.vrot * safeDt;
      if (fb.y > 720) {
        this.fallingBubbles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= safeDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 420 * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.rot += p.vrot * safeDt;
    }

    // Update floating score texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= safeDt;
      ft.y -= 48 * safeDt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  getSnapshot() {
    return {
      score: this.score,
      level: this.level,
      combo: this.combo,
      shotsFired: this.shotsFired,
      bubblesPopped: this.bubblesPopped,
      missesLeft: this.missesLeft,
      missLimit: this.missLimit,
      status: this.status,
    };
  }

  emitState() {
    this.callbacks.onStateChange?.(this.getSnapshot());
  }
}

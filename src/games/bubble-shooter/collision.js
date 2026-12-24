/**
 * Hexagonal grid math, swept collision detection, snapping, and aim trajectory.
 */

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 680;
export const BUBBLE_RADIUS = 19;
export const PLAY_LEFT = 21;
export const PLAY_RIGHT = 459;
export const TOP_OFFSET = 26;
export const ROW_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3);
export const EVEN_COLS = 11;
export const ODD_COLS = 10;
export const MAX_ROWS = 16;
export const DANGER_Y = 486;
export const LAUNCHER_X = CANVAS_WIDTH / 2;
export const LAUNCHER_Y = 602;
export const COLLISION_DISTANCE = BUBBLE_RADIUS * 1.78;
export const MIN_AIM_ANGLE = -Math.PI + 0.15;
export const MAX_AIM_ANGLE = -0.15;

export function isIndentedRow(row, rowParity) {
  return ((row + rowParity) % 2 + 2) % 2 === 1;
}

export function getColsForRow(row, rowParity) {
  return isIndentedRow(row, rowParity) ? ODD_COLS : EVEN_COLS;
}

export function gridToPixel(row, col, rowParity) {
  const indented = isIndentedRow(row, rowParity);
  const xOffset = indented ? BUBBLE_RADIUS * 2 : BUBBLE_RADIUS;
  const x = PLAY_LEFT + xOffset + col * BUBBLE_RADIUS * 2;
  const y = TOP_OFFSET + BUBBLE_RADIUS + row * ROW_HEIGHT;
  return { x, y };
}

export function getNeighbors(row, col, rowParity, maxRows = MAX_ROWS) {
  const indented = isIndentedRow(row, rowParity);
  const offsets = indented
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const neighbors = [];
  for (const [dr, dc] of offsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < maxRows) {
      const cols = getColsForRow(nr, rowParity);
      if (nc >= 0 && nc < cols) {
        neighbors.push({ row: nr, col: nc });
      }
    }
  }
  return neighbors;
}

export function clampAimAngle(angle) {
  let a = angle;
  // If pointing downward, snap toward the nearer upward side
  if (a > 0) {
    a = a < Math.PI / 2 ? MAX_AIM_ANGLE : MIN_AIM_ANGLE;
  }
  return Math.max(MIN_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, a));
}

export function findCollidingCell(x, y, grid, rowParity) {
  const minDistSq = COLLISION_DISTANCE * COLLISION_DISTANCE;
  let closest = null;
  let closestDistSq = Infinity;

  for (let r = 0; r < grid.length; r += 1) {
    const rowArr = grid[r];
    if (!rowArr) continue;
    for (let c = 0; c < rowArr.length; c += 1) {
      if (!rowArr[c]) continue;
      const pos = gridToPixel(r, c, rowParity);
      const dx = x - pos.x;
      const dy = y - pos.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= minDistSq && distSq < closestDistSq) {
        closestDistSq = distSq;
        closest = { row: r, col: c };
      }
    }
  }
  return closest;
}

export function findSnapCell(x, y, grid, rowParity, hitCell = null) {
  let candidates = [];

  if (hitCell) {
    const neighbors = getNeighbors(hitCell.row, hitCell.col, rowParity, MAX_ROWS);
    for (const n of neighbors) {
      if (!grid[n.row] || !grid[n.row][n.col]) {
        candidates.push(n);
      }
    }
  } else {
    // Hit ceiling: check empty slots in row 0 first
    const cols0 = getColsForRow(0, rowParity);
    for (let c = 0; c < cols0; c += 1) {
      if (!grid[0] || !grid[0][c]) {
        candidates.push({ row: 0, col: c });
      }
    }
  }

  // Fallback: search nearby rows if immediate neighbors are somehow full
  if (candidates.length === 0) {
    const approxRow = Math.max(
      0,
      Math.min(MAX_ROWS - 1, Math.round((y - TOP_OFFSET - BUBBLE_RADIUS) / ROW_HEIGHT))
    );
    for (let r = Math.max(0, approxRow - 2); r <= Math.min(MAX_ROWS - 1, approxRow + 2); r += 1) {
      const cols = getColsForRow(r, rowParity);
      for (let c = 0; c < cols; c += 1) {
        if (!grid[r] || !grid[r][c]) {
          candidates.push({ row: r, col: c });
        }
      }
    }
  }

  let best = null;
  let bestDistSq = Infinity;

  for (const cand of candidates) {
    const pos = gridToPixel(cand.row, cand.col, rowParity);
    const dx = x - pos.x;
    const dy = y - pos.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = cand;
    }
  }

  return best;
}

/**
 * Step a moving projectile with sub-stepping to prevent tunneling.
 * Returns { x, y, vx, vy, bounced, hit, hitCell }.
 */
export function advanceProjectile(shot, dt, grid, rowParity) {
  let { x, y, vx, vy } = shot;
  const speed = Math.hypot(vx, vy);
  const totalDist = speed * dt;
  const maxStep = BUBBLE_RADIUS * 0.35;
  const steps = Math.max(1, Math.ceil(totalDist / maxStep));
  const stepDt = dt / steps;
  let bounced = false;

  for (let i = 0; i < steps; i += 1) {
    x += vx * stepDt;
    y += vy * stepDt;

    if (x - BUBBLE_RADIUS <= PLAY_LEFT) {
      x = PLAY_LEFT + BUBBLE_RADIUS + (PLAY_LEFT + BUBBLE_RADIUS - x);
      vx = Math.abs(vx);
      bounced = true;
    } else if (x + BUBBLE_RADIUS >= PLAY_RIGHT) {
      x = PLAY_RIGHT - BUBBLE_RADIUS - (x - (PLAY_RIGHT - BUBBLE_RADIUS));
      vx = -Math.abs(vx);
      bounced = true;
    }

    if (y - BUBBLE_RADIUS <= TOP_OFFSET) {
      y = TOP_OFFSET + BUBBLE_RADIUS;
      return { x, y, vx, vy, bounced, hit: true, hitCell: null };
    }

    const hitCell = findCollidingCell(x, y, grid, rowParity);
    if (hitCell) {
      return { x, y, vx, vy, bounced, hit: true, hitCell };
    }
  }

  return { x, y, vx, vy, bounced, hit: false, hitCell: null };
}

/**
 * Compute dotted aiming trajectory with wall reflections up to collision.
 */
export function computeTrajectory(startX, startY, angle, grid, rowParity, maxBounces = 2) {
  const safeAngle = clampAimAngle(angle);
  let x = startX;
  let y = startY;
  let vx = Math.cos(safeAngle);
  let vy = Math.sin(safeAngle);
  const step = 6;
  const points = [{ x, y }];
  let bounces = 0;
  let hitCell = null;

  for (let i = 0; i < 260; i += 1) {
    x += vx * step;
    y += vy * step;

    if (x - BUBBLE_RADIUS <= PLAY_LEFT) {
      x = PLAY_LEFT + BUBBLE_RADIUS;
      vx = Math.abs(vx);
      bounces += 1;
      points.push({ x, y });
      if (bounces > maxBounces) break;
    } else if (x + BUBBLE_RADIUS >= PLAY_RIGHT) {
      x = PLAY_RIGHT - BUBBLE_RADIUS;
      vx = -Math.abs(vx);
      bounces += 1;
      points.push({ x, y });
      if (bounces > maxBounces) break;
    }

    if (y - BUBBLE_RADIUS <= TOP_OFFSET) {
      y = TOP_OFFSET + BUBBLE_RADIUS;
      points.push({ x, y });
      break;
    }

    hitCell = findCollidingCell(x, y, grid, rowParity);
    if (hitCell) {
      points.push({ x, y });
      break;
    }
  }

  const endPoint = points[points.length - 1];
  const snapCell = findSnapCell(endPoint.x, endPoint.y, grid, rowParity, hitCell);
  const snapPos = snapCell ? gridToPixel(snapCell.row, snapCell.col, rowParity) : null;

  return { points, snapCell, snapPos };
}

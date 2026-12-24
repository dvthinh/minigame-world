/**
 * High-DPI HTML5 Canvas renderer for Bubble Shooter (egg-themed visual style).
 */
import {
  BUBBLE_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DANGER_Y,
  LAUNCHER_X,
  LAUNCHER_Y,
  PLAY_LEFT,
  PLAY_RIGHT,
  TOP_OFFSET,
  gridToPixel,
} from './collision.js';
import { EGG_PALETTE } from './engine.js';

function drawEggBubble(ctx, x, y, radius, colorId, options = {}) {
  const palette = EGG_PALETTE[colorId] || EGG_PALETTE[0];
  const scale = options.scale ?? 1;
  const rot = options.rot ?? 0;
  const alpha = options.alpha ?? 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (rot !== 0) ctx.rotate(rot);
  ctx.scale(scale, scale);

  const rx = radius * 0.94;
  const ry = radius * 1.03;

  // Soft drop shadow
  ctx.beginPath();
  ctx.ellipse(0, 3, rx * 0.94, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(4, 8, 20, 0.34)';
  ctx.fill();

  // Main glossy egg gradient
  const grad = ctx.createRadialGradient(-rx * 0.32, -ry * 0.35, radius * 0.12, 0, 0, radius * 1.15);
  grad.addColorStop(0, palette.light);
  grad.addColorStop(0.42, palette.fill);
  grad.addColorStop(1, palette.dark);

  // Subtle egg silhouette (slightly tapered top, rounder base)
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(rx * 0.85, -ry * 0.95, rx * 1.05, 0.1 * ry, rx * 0.92, ry * 0.52);
  ctx.bezierCurveTo(rx * 0.76, ry * 1.02, -rx * 0.76, ry * 1.02, -rx * 0.92, ry * 0.52);
  ctx.bezierCurveTo(-rx * 1.05, 0.1 * ry, -rx * 0.85, -ry * 0.95, 0, -ry);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Clip shell pattern inside egg
  ctx.save();
  ctx.clip();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2;

  if (palette.pattern === 'spots') {
    ctx.beginPath();
    ctx.arc(-5, 3, 3.6, 0, Math.PI * 2);
    ctx.arc(6, -1, 2.8, 0, Math.PI * 2);
    ctx.arc(2, 9, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (palette.pattern === 'stripes') {
    ctx.beginPath();
    ctx.moveTo(-rx, -2);
    ctx.quadraticCurveTo(0, 4, rx, -2);
    ctx.moveTo(-rx, 6);
    ctx.quadraticCurveTo(0, 11, rx, 6);
    ctx.stroke();
  } else if (palette.pattern === 'dots') {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(i * 6.5, 4 + Math.abs(i) * 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (palette.pattern === 'zigzag') {
    ctx.beginPath();
    ctx.moveTo(-rx, 3);
    ctx.lineTo(-7, -2);
    ctx.lineTo(0, 5);
    ctx.lineTo(7, -2);
    ctx.lineTo(rx, 3);
    ctx.stroke();
  } else if (palette.pattern === 'stars') {
    ctx.beginPath();
    ctx.arc(-5, 4, 2.2, 0, Math.PI * 2);
    ctx.arc(5, 5, 2.2, 0, Math.PI * 2);
    ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (palette.pattern === 'rings') {
    ctx.beginPath();
    ctx.arc(0, 4, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Glossy specular shine
  ctx.beginPath();
  ctx.ellipse(-rx * 0.34, -ry * 0.38, rx * 0.25, ry * 0.14, -0.55, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.fill();

  ctx.restore();

  // Crisp outer rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.restore();
}

function drawTrajectory(ctx, trajectory, colorId, time) {
  if (!trajectory || !trajectory.points || trajectory.points.length < 2) return;
  const palette = EGG_PALETTE[colorId] || EGG_PALETTE[0];

  ctx.save();
  ctx.lineCap = 'round';

  // Walk along segments placing evenly spaced glowing dots
  const dotSpacing = 14;
  let carry = (time * 55) % dotSpacing;

  for (let i = 0; i < trajectory.points.length - 1; i += 1) {
    const a = trajectory.points[i];
    const b = trajectory.points[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen < 1) continue;
    const dx = (b.x - a.x) / segLen;
    const dy = (b.y - a.y) / segLen;

    let dist = carry;
    while (dist < segLen) {
      const px = a.x + dx * dist;
      const py = a.y + dy * dist;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = palette.light;
      ctx.globalAlpha = 0.78;
      ctx.fill();
      dist += dotSpacing;
    }
    carry = dist - segLen;
  }

  // Subtle target snap preview ring
  if (trajectory.snapPos) {
    ctx.globalAlpha = 0.38 + Math.sin(time * 6) * 0.12;
    ctx.beginPath();
    ctx.arc(trajectory.snapPos.x, trajectory.snapPos.y, BUBBLE_RADIUS * 0.88, 0, Math.PI * 2);
    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLauncher(ctx, engine) {
  ctx.save();

  // Base pedestal
  const baseGrad = ctx.createRadialGradient(LAUNCHER_X, LAUNCHER_Y + 6, 6, LAUNCHER_X, LAUNCHER_Y + 6, 46);
  baseGrad.addColorStop(0, '#334155');
  baseGrad.addColorStop(1, '#0f172a');

  ctx.beginPath();
  ctx.arc(LAUNCHER_X, LAUNCHER_Y + 6, 42, Math.PI, 0);
  ctx.lineTo(LAUNCHER_X + 46, LAUNCHER_Y + 34);
  ctx.lineTo(LAUNCHER_X - 46, LAUNCHER_Y + 34);
  ctx.closePath();
  ctx.fillStyle = baseGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rotating aiming barrel
  ctx.save();
  ctx.translate(LAUNCHER_X, LAUNCHER_Y);
  ctx.rotate(engine.aimAngle + Math.PI / 2);

  const barrelGrad = ctx.createLinearGradient(-13, 0, 13, 0);
  barrelGrad.addColorStop(0, '#1e293b');
  barrelGrad.addColorStop(0.5, '#64748b');
  barrelGrad.addColorStop(1, '#1e293b');

  ctx.beginPath();
  ctx.roundRect(-13, -44, 26, 44, 8);
  ctx.fillStyle = barrelGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Glowing sight arrow on barrel
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(6, -26);
  ctx.lineTo(-6, -26);
  ctx.closePath();
  ctx.fillStyle = '#22d3ee';
  ctx.fill();

  ctx.restore();

  // Current loaded egg
  drawEggBubble(ctx, LAUNCHER_X, LAUNCHER_Y, BUBBLE_RADIUS * 1.02, engine.currentBubble);

  // Next egg nest (bottom left)
  const nestX = 96;
  const nestY = 612;
  ctx.beginPath();
  ctx.arc(nestX, nestY, 26, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawEggBubble(ctx, nestX, nestY, BUBBLE_RADIUS * 0.78, engine.nextBubble);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEXT', nestX, nestY + 40);

  // Miss counter pips (bottom right)
  const missX = CANVAS_WIDTH - 96;
  const missY = 612;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEW ROW IN', missX, missY - 14);

  const pipCount = engine.missLimit;
  const spacing = 14;
  const startX = missX - ((pipCount - 1) * spacing) / 2;
  for (let i = 0; i < pipCount; i += 1) {
    const active = i < engine.missesLeft;
    ctx.beginPath();
    ctx.arc(startX + i * spacing, missY + 4, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = active
      ? engine.missesLeft === 1
        ? '#fb7185'
        : '#38bdf8'
      : 'rgba(148, 163, 184, 0.2)';
    ctx.fill();
  }

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 11px "Outfit", sans-serif';
  ctx.fillText(`LVL ${engine.level}`, missX, missY + 30);

  ctx.restore();
}

export function renderBubbleShooter(ctx, engine, options = {}) {
  const showTrajectory = options.showTrajectory !== false;

  ctx.save();

  // Screen shake when ceiling drops
  if (engine.shakeTime > 0) {
    const mag = (engine.shakeTime / 0.22) * 5;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.65, '#131d38');
  bg.addColorStop(1, '#0b1122');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Playfield container frame
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.fillRect(PLAY_LEFT, TOP_OFFSET, PLAY_RIGHT - PLAY_LEFT, CANVAS_HEIGHT - TOP_OFFSET - 14);

  // Subtle decorative starry dots in playfield
  ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
  for (let i = 0; i < 18; i += 1) {
    const sx = PLAY_LEFT + ((i * 83) % (PLAY_RIGHT - PLAY_LEFT));
    const sy = TOP_OFFSET + 20 + ((i * 137) % 440);
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Left, right, top neon borders
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PLAY_LEFT, CANVAS_HEIGHT - 16);
  ctx.lineTo(PLAY_LEFT, TOP_OFFSET);
  ctx.lineTo(PLAY_RIGHT, TOP_OFFSET);
  ctx.lineTo(PLAY_RIGHT, CANVAS_HEIGHT - 16);
  ctx.stroke();

  // Top ceiling bar
  const ceilGrad = ctx.createLinearGradient(PLAY_LEFT, 0, PLAY_RIGHT, 0);
  ceilGrad.addColorStop(0, '#4f46e5');
  ceilGrad.addColorStop(0.5, '#06b6d4');
  ceilGrad.addColorStop(1, '#4f46e5');
  ctx.fillStyle = ceilGrad;
  ctx.fillRect(PLAY_LEFT - 1, TOP_OFFSET - 6, PLAY_RIGHT - PLAY_LEFT + 2, 6);

  // Danger line
  const dangerPulse = 0.45 + Math.sin(engine.time * 4) * 0.2;
  ctx.save();
  ctx.strokeStyle = `rgba(251, 113, 133, ${dangerPulse})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(PLAY_LEFT + 4, DANGER_Y);
  ctx.lineTo(PLAY_RIGHT - 4, DANGER_Y);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
  ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('DANGER LINE', PLAY_RIGHT - 8, DANGER_Y - 5);

  // Trajectory preview (only when not mid-shot and playing)
  if (showTrajectory && !engine.projectile && engine.status === 'playing') {
    drawTrajectory(ctx, engine.trajectory, engine.currentBubble, engine.time);
  }

  // Grid eggs
  for (let r = 0; r < engine.grid.length; r += 1) {
    const rowArr = engine.grid[r];
    if (!rowArr) continue;
    for (let c = 0; c < rowArr.length; c += 1) {
      const bubble = rowArr[c];
      if (!bubble) continue;
      const pos = gridToPixel(r, c, engine.rowParity);
      const wobbleOffset = bubble.wobble > 0 ? Math.sin(engine.time * 45) * bubble.wobble * 4 : 0;
      drawEggBubble(ctx, pos.x + wobbleOffset, pos.y, BUBBLE_RADIUS, bubble.colorId, {
        scale: bubble.scale,
      });
    }
  }

  // Falling detached eggs
  for (const fb of engine.fallingBubbles) {
    drawEggBubble(ctx, fb.x, fb.y, BUBBLE_RADIUS, fb.colorId, { rot: fb.rot });
  }

  // Flying shot
  if (engine.projectile) {
    drawEggBubble(ctx, engine.projectile.x, engine.projectile.y, BUBBLE_RADIUS, engine.projectile.colorId);
  }

  // Launcher & bottom controls
  drawLauncher(ctx, engine);

  // Burst particles
  for (const p of engine.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.kind === 'shard') {
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.8, p.size * 0.6);
      ctx.lineTo(-p.size * 0.7, p.size * 0.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating score popups
  for (const ft of engine.floatingTexts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${ft.size}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(9, 13, 26, 0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Expressive cartoon HTML5 Canvas renderer for G-Man Toilet: Laser Rush.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './entities.js';

function drawBackground(ctx, scrollOffset, time) {
  // Night sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#070b18');
  sky.addColorStop(0.65, '#111936');
  sky.addColorStop(1, '#1b1640');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Twinkling stars
  for (let i = 0; i < 28; i += 1) {
    const sx = ((i * 97 - scrollOffset * 0.25) % CANVAS_WIDTH + CANVAS_WIDTH) % CANVAS_WIDTH;
    const sy = 44 + ((i * 53) % 210);
    const twinkle = 0.3 + 0.45 * Math.sin(time * 3 + i);
    ctx.fillStyle = `rgba(226, 232, 240, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
    ctx.fill();
  }

  // Far parallax city silhouettes
  const farOffset = (scrollOffset * 0.45) % 160;
  ctx.fillStyle = '#0d152c';
  for (let x = -farOffset; x < CANVAS_WIDTH + 160; x += 80) {
    const idx = Math.abs(Math.floor((x + farOffset) / 80));
    const h = 70 + ((idx * 37) % 85);
    ctx.fillRect(x, CANVAS_HEIGHT - h, 66, h);
  }

  // Near neon skyline
  const nearOffset = (scrollOffset * 0.9) % 180;
  for (let i = -1; i < 7; i += 1) {
    const bx = i * 110 - (nearOffset % 110);
    const h = 52 + ((Math.abs(i + 12) * 43) % 72);
    ctx.fillStyle = '#152042';
    ctx.fillRect(bx, CANVAS_HEIGHT - h, 88, h);
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, CANVAS_HEIGHT - h, 88, h);

    // Glowing windows
    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    for (let wy = CANVAS_HEIGHT - h + 10; wy < CANVAS_HEIGHT - 12; wy += 16) {
      for (let wx = bx + 12; wx < bx + 76; wx += 18) {
        if ((wx + wy) % 3 !== 0) {
          ctx.fillRect(wx, wy, 8, 8);
        }
      }
    }
  }

  // Subtle neon ground strip
  const groundGrad = ctx.createLinearGradient(0, CANVAS_HEIGHT - 8, 0, CANVAS_HEIGHT);
  groundGrad.addColorStop(0, 'rgba(34, 211, 238, 0.35)');
  groundGrad.addColorStop(1, 'rgba(99, 102, 241, 0.15)');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, CANVAS_HEIGHT - 6, CANVAS_WIDTH, 6);
}

function drawGManToilet(ctx, engine) {
  const p = engine.player;
  const time = engine.time;

  // Blink during brief invulnerability frames
  if (p.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
    return;
  }

  const bob = Math.sin(time * 8) * 2.5;
  const recoilX = p.recoil > 0 ? -3 : 0;

  ctx.save();
  ctx.translate(p.x + recoilX, p.y + bob);

  // Dual Jetpack thruster flames shooting out the back
  const flameLen = 14 + Math.sin(time * 42) * 6;
  const flameGrad = ctx.createLinearGradient(-28, 12, -28 - flameLen, 12);
  flameGrad.addColorStop(0, '#ffffff');
  flameGrad.addColorStop(0.35, '#22d3ee');
  flameGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.moveTo(-24, 5);
  ctx.lineTo(-26 - flameLen, 11);
  ctx.lineTo(-24, 17);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-18, 22);
  ctx.lineTo(-20 - flameLen * 0.8, 26);
  ctx.lineTo(-14, 28);
  ctx.closePath();
  ctx.fill();

  // Toilet Tank (back left)
  const ceramicGrad = ctx.createLinearGradient(-24, -10, 22, 24);
  ceramicGrad.addColorStop(0, '#ffffff');
  ceramicGrad.addColorStop(0.55, '#e2e8f0');
  ceramicGrad.addColorStop(1, '#94a3b8');

  ctx.fillStyle = ceramicGrad;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-27, -14, 16, 30, 4);
  ctx.fill();
  ctx.stroke();

  // Tank lid & chrome flush handle
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(-29, -17, 20, 5, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-27, -8);
  ctx.lineTo(-33, -10);
  ctx.stroke();

  // Toilet Bowl & Pedestal
  ctx.fillStyle = ceramicGrad;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-13, 3);
  ctx.lineTo(24, 3);
  ctx.quadraticCurveTo(25, 21, 8, 23);
  ctx.lineTo(12, 29);
  ctx.lineTo(-16, 29);
  ctx.lineTo(-11, 21);
  ctx.quadraticCurveTo(-15, 14, -13, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim seat lip
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-15, 0, 42, 6, 3);
  ctx.fill();
  ctx.stroke();

  // Side neon thruster nozzle
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(-22, 7, 14, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(-19, 10, 8, 3);

  // G-Man's tiny suit collar & tie rising out of the bowl
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(-5, -5, 20, 7, 3);
  ctx.fill();
  // Crisp shirt V & purple tie
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(2, -5);
  ctx.lineTo(9, -5);
  ctx.lineTo(6, 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6366f1';
  ctx.fillRect(4.5, -4, 2.5, 5);

  // G-Man Head!
  const skinGrad = ctx.createRadialGradient(4, -18, 3, 5, -16, 17);
  skinGrad.addColorStop(0, '#fde2c8');
  skinGrad.addColorStop(1, '#e6b18a');
  ctx.fillStyle = skinGrad;
  ctx.strokeStyle = '#7c4a2d';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(6, -17, 13.5, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Swept neat G-Man hair
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-7, -20);
  ctx.quadraticCurveTo(-6, -35, 9, -33);
  ctx.quadraticCurveTo(21, -31, 18, -21);
  ctx.quadraticCurveTo(10, -25, 0, -24);
  ctx.quadraticCurveTo(-5, -22, -7, -20);
  ctx.closePath();
  ctx.fill();

  // Intense furrowed eyebrows
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(3, -22);
  ctx.lineTo(10, -20);
  ctx.moveTo(12, -20);
  ctx.lineTo(18, -22);
  ctx.stroke();

  // Iconic Glowing Golden Laser Eyes!
  const eyeGlow = engine.beamActiveTimer > 0 ? 18 : 9;
  ctx.save();
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = eyeGlow;
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(8, -17, 3.2, 2.3, 0, 0, Math.PI * 2);
  ctx.ellipse(15.5, -17, 3.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cheeky G-Man smirk
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(6, -9);
  ctx.quadraticCurveTo(12, -7, 16, -10.5);
  ctx.stroke();

  // Shield Bubble if protected by Golden Plunger
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.65 + Math.sin(time * 8) * 0.2})`;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, -2, 39, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawHyperBeam(ctx, engine) {
  if (engine.beamActiveTimer <= 0) return;
  const p = engine.player;
  const startX = p.x + 18;
  const beamY = p.y - 14;
  const pulse = 1 + Math.sin(engine.time * 55) * 0.12;
  const outerH = 54 * pulse;
  const coreH = 22 * pulse;

  ctx.save();
  // Outer golden energy aura
  const outerGrad = ctx.createLinearGradient(0, beamY - outerH / 2, 0, beamY + outerH / 2);
  outerGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
  outerGrad.addColorStop(0.25, 'rgba(250, 204, 21, 0.72)');
  outerGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.95)');
  outerGrad.addColorStop(0.75, 'rgba(250, 204, 21, 0.72)');
  outerGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = outerGrad;
  ctx.fillRect(startX, beamY - outerH / 2, CANVAS_WIDTH - startX, outerH);

  // Blinding white core
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(startX, beamY - coreH / 2, CANVAS_WIDTH - startX, coreH);

  // Origin flare at G-Man's eyes
  ctx.beginPath();
  ctx.arc(startX, beamY, outerH * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, en, time) {
  ctx.save();
  ctx.translate(en.x, en.y);

  const flash = en.hitFlash > 0;

  if (en.type === 'cameraman') {
    // Tiny black suit torso
    ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-12, 4, 24, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-2, 7, 4, 11); // necktie

    // Retro CCTV Camera Head
    ctx.fillStyle = flash ? '#ffffff' : '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-18, -19, 34, 22, 5);
    ctx.fill();
    ctx.stroke();

    // Camera lens facing left toward G-Man
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-12, -8, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-12, -8, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (en.type === 'speakerman') {
    // Suit body
    ctx.fillStyle = flash ? '#ffffff' : '#1f2937';
    ctx.beginPath();
    ctx.roundRect(-13, 6, 26, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(-2, 8, 4, 11);

    // Speaker Box Head
    ctx.fillStyle = flash ? '#ffffff' : '#111827';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-18, -21, 36, 26, 6);
    ctx.fill();
    ctx.stroke();

    // Pulsing Bass Woofer Cone
    const beat = 1 + Math.sin(time * 18 + en.phase) * 0.14;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-2, -8, 9 * beat, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-2, -8, 4 * beat, 0, Math.PI * 2);
    ctx.fill();
  } else if (en.type === 'tvboss') {
    // Giant TV-Man Boss!
    // Suit shoulders
    ctx.fillStyle = flash ? '#ffffff' : '#1e1b4b';
    ctx.beginPath();
    ctx.roundRect(-28, 16, 56, 22, 8);
    ctx.fill();

    // TV Antennas
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -28);
    ctx.lineTo(-22, -42);
    ctx.moveTo(10, -28);
    ctx.lineTo(22, -42);
    ctx.stroke();

    // CRT Television Head
    ctx.fillStyle = flash ? '#ffffff' : '#2e1065';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-34, -28, 68, 46, 10);
    ctx.fill();
    ctx.stroke();

    // Glowing Purple Screen
    ctx.fillStyle = flash ? '#fef08a' : '#7e22ce';
    ctx.beginPath();
    ctx.roundRect(-27, -21, 54, 32, 6);
    ctx.fill();

    // Angry Pixel Face ">:("
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('>:(', 0, -5);

    // Boss HP Bar above head
    const barW = 70;
    const ratio = Math.max(0, en.hp / en.maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-barW / 2, -48, barW, 7);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(-barW / 2, -48, barW * ratio, 7);
  }

  ctx.restore();
}

function drawPowerup(ctx, pu, time) {
  ctx.save();
  ctx.translate(pu.x, pu.y);

  const pulse = 1 + Math.sin(time * 8 + pu.bobPhase) * 0.08;
  ctx.scale(pulse, pulse);

  const colors = {
    shield: { bg: '#0284c7', border: '#7dd3fc', label: 'SHD' },
    spread: { bg: '#d97706', border: '#fde047', label: '3X' },
    charge: { bg: '#059669', border: '#6ee7b7', label: '⚡' },
  };
  const style = colors[pu.type] || colors.shield;

  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = style.bg;
  ctx.fill();
  ctx.strokeStyle = style.border;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.label, 0, 1);

  ctx.restore();
}

function drawInCanvasHud(ctx, engine) {
  ctx.save();

  // Semi-transparent top status bar
  ctx.fillStyle = 'rgba(9, 13, 26, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 38);
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(CANVAS_WIDTH, 38);
  ctx.stroke();

  // HP Hearts (left)
  for (let i = 0; i < engine.player.maxHp; i += 1) {
    const hx = 22 + i * 24;
    const hy = 19;
    const active = i < engine.player.hp;
    ctx.fillStyle = active ? '#fb7185' : 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.arc(hx - 4, hy - 2, 5, 0, Math.PI * 2);
    ctx.arc(hx + 4, hy - 2, 5, 0, Math.PI * 2);
    ctx.moveTo(hx - 9, hy);
    ctx.lineTo(hx, hy + 9);
    ctx.lineTo(hx + 9, hy);
    ctx.fill();
  }

  // Wave badge (center-left)
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 12px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WAVE ${engine.wave}`, 108, 23);

  // Active Triple-Laser badge
  if (engine.player.spreadTimer > 0) {
    ctx.fillStyle = '#fde047';
    ctx.fillText(`3X LASER ${engine.player.spreadTimer.toFixed(0)}s`, 182, 23);
  }

  // Flush Hyper-Beam Charge Bar (right)
  const barW = 156;
  const barX = CANVAS_WIDTH - barW - 16;
  const barY = 12;
  const ready = engine.beamCharge >= 100 && engine.beamActiveTimer <= 0;

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 14, 7);
  ctx.fill();

  const fillW = Math.max(0, (engine.beamCharge / 100) * barW);
  if (fillW > 0) {
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(1, '#fde047');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, 14, 7);
    ctx.fill();
  }

  ctx.strokeStyle = ready ? '#fef08a' : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = ready ? 1.8 : 1;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 14, 7);
  ctx.stroke();

  ctx.fillStyle = ready ? '#090d1a' : '#e2e8f0';
  ctx.font = '800 10px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    ready ? 'HYPER BEAM READY [SPACE]!' : `BEAM ${Math.round(engine.beamCharge)}%`,
    barX + barW / 2,
    barY + 10.5
  );

  ctx.restore();
}

export function renderGManToilet(ctx, engine) {
  ctx.save();

  if (engine.shakeTime > 0) {
    const mag = (engine.shakeTime / 0.45) * 6;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  drawBackground(ctx, engine.scrollOffset, engine.time);

  // Power-ups
  for (const pu of engine.powerups) {
    drawPowerup(ctx, pu, engine.time);
  }

  // Player Eye Lasers
  for (const l of engine.playerLasers) {
    ctx.save();
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10;
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.roundRect(l.x - l.width / 2, l.y - l.height / 2, l.width, l.height, 3);
    ctx.fill();
    ctx.restore();
  }

  // Giant G-Man Hyper-Beam
  drawHyperBeam(ctx, engine);

  // Enemies
  for (const en of engine.enemies) {
    drawEnemy(ctx, en, engine.time);
  }

  // Enemy projectiles
  for (const shot of engine.enemyShots) {
    ctx.save();
    ctx.translate(shot.x, shot.y);
    if (shot.kind === 'sound') {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 8, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
    } else if (shot.kind === 'tv') {
      ctx.fillStyle = '#c084fc';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fb7185';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Player: G-Man Toilet
  drawGManToilet(ctx, engine);

  // Explosion particles
  for (const pt of engine.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Comic Floating Texts
  for (const ft of engine.floatingTexts) {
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

  // Top HUD bar
  drawInCanvasHud(ctx, engine);

  ctx.restore();
}

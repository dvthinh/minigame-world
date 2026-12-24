/**
 * G-Man Toilet: Laser Rush — core arcade action engine (framework-agnostic).
 */
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  MAX_PLAYER_HP,
  PLAYER_SPEED,
  POWERUP_TYPES,
  boxesOverlap,
  calculateEnemyScore,
  clampPlayerPosition,
  createEnemy,
  getWaveFromDefeated,
} from './entities.js';

const FUN_CALLOUTS = ['FLUSHED!', 'DOP DOP!', 'SKIBIDI ZAP!', 'LASERED!', 'BZZZT!'];

export class GManToiletEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.reset();
  }

  reset() {
    this.player = {
      x: 108,
      y: CANVAS_HEIGHT / 2 + 10,
      width: 54,
      height: 56,
      hp: MAX_PLAYER_HP,
      maxHp: MAX_PLAYER_HP,
      shield: false,
      spreadTimer: 0,
      invulnTimer: 0,
      fireTimer: 0,
      recoil: 0,
    };

    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
      pointerTarget: null, // { x, y } when dragging on canvas
    };

    this.score = 0;
    this.wave = 1;
    this.defeated = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.beamCharge = 40; // Starts with 40% charge so players get to try the Mega Beam quickly!
    this.beamActiveTimer = 0;
    this.bossSpawnedForWave = 0;
    this.spawnTimer = 0.6;
    this.status = 'playing'; // 'playing' | 'paused' | 'gameover'

    this.playerLasers = [];
    this.enemyShots = [];
    this.enemies = [];
    this.powerups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.scrollOffset = 0;
    this.shakeTime = 0;
    this.time = 0;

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

  setKey(key, pressed) {
    if (key in this.input) {
      this.input[key] = pressed;
    }
  }

  setPointerTarget(x, y) {
    if (x === null || y === null) {
      this.input.pointerTarget = null;
    } else {
      this.input.pointerTarget = { x, y };
    }
  }

  firePlayerLaser() {
    const p = this.player;
    const isSpread = p.spreadTimer > 0;
    const baseY = p.y - 10; // G-Man's glowing eyes!
    const baseX = p.x + 24;

    if (isSpread) {
      const angles = [-0.2, 0, 0.2];
      for (const a of angles) {
        this.playerLasers.push({
          x: baseX,
          y: baseY,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620,
          width: 24,
          height: 7,
          damage: 1,
          color: '#fde047',
        });
      }
    } else {
      // Twin eye lasers!
      this.playerLasers.push(
        {
          x: baseX,
          y: baseY - 4,
          vx: 640,
          vy: 0,
          width: 24,
          height: 5,
          damage: 1,
          color: '#facc15',
        },
        {
          x: baseX,
          y: baseY + 4,
          vx: 640,
          vy: 0,
          width: 24,
          height: 5,
          damage: 1,
          color: '#fde047',
        }
      );
    }

    p.recoil = 0.08;
    this.callbacks.onSound?.('shoot');
  }

  triggerHyperBeam() {
    if (this.status !== 'playing') return false;
    if (this.beamCharge < 100 || this.beamActiveTimer > 0) return false;

    this.beamCharge = 0;
    this.beamActiveTimer = 1.65;
    this.shakeTime = 0.45;
    this.addFloatingText(this.player.x + 90, this.player.y - 36, 'G-MAN HYPER BEAM!!', '#fde047', 22);
    this.callbacks.onSound?.('clear', 4, 3);
    this.emitState();
    return true;
  }

  spawnExplosion(x, y, color = '#38bdf8', count = 12) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 5,
        color,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
      });
    }
  }

  addFloatingText(x, y, text, color = '#fde047', size = 17) {
    this.floatingTexts.push({
      x: Math.max(70, Math.min(CANVAS_WIDTH - 70, x)),
      y: Math.max(55, Math.min(CANVAS_HEIGHT - 28, y)),
      text,
      color,
      size,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  maybeDropPowerup(x, y, guaranteed = false) {
    if (!guaranteed && Math.random() > 0.22) return;
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    this.powerups.push({
      x,
      y,
      vx: -95,
      width: 30,
      height: 30,
      type,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  handleEnemyDefeated(enemy) {
    this.defeated += 1;
    this.combo += 1;
    this.comboTimer = 2.6;

    const points = calculateEnemyScore(enemy.score, this.combo, this.wave);
    this.score += points;
    this.beamCharge = Math.min(100, this.beamCharge + enemy.chargeReward);

    const nextWave = getWaveFromDefeated(this.defeated);
    if (nextWave > this.wave) {
      this.wave = nextWave;
      this.addFloatingText(CANVAS_WIDTH / 2, 100, `WAVE ${this.wave}!`, '#38bdf8', 26);
    }

    const color =
      enemy.type === 'tvboss' ? '#c084fc' : enemy.type === 'speakerman' ? '#22d3ee' : '#fb7185';
    this.spawnExplosion(enemy.x, enemy.y, color, enemy.type === 'tvboss' ? 28 : 14);

    if (enemy.type === 'tvboss') {
      this.shakeTime = 0.35;
      this.addFloatingText(enemy.x, enemy.y - 16, `TV BOSS FLUSHED! +${points}`, '#fde047', 21);
      this.maybeDropPowerup(enemy.x, enemy.y, true);
      this.callbacks.onSound?.('clear', 3, 2);
    } else {
      const shout = FUN_CALLOUTS[this.defeated % FUN_CALLOUTS.length];
      this.addFloatingText(enemy.x, enemy.y - 8, `${shout} +${points}`, '#fde68a', 15);
      this.maybeDropPowerup(enemy.x, enemy.y, false);
      this.callbacks.onSound?.('pop', Math.min(this.combo, 6));
    }

    this.emitState();
  }

  damagePlayer() {
    const p = this.player;
    if (p.invulnTimer > 0 || this.status !== 'playing') return;

    if (p.shield) {
      p.shield = false;
      p.invulnTimer = 1.0;
      this.shakeTime = 0.2;
      this.spawnExplosion(p.x, p.y, '#22d3ee', 16);
      this.addFloatingText(p.x + 20, p.y - 26, 'TOILET LID BLOCKED!', '#38bdf8', 16);
      this.callbacks.onSound?.('bounce');
      this.emitState();
      return;
    }

    p.hp -= 1;
    p.invulnTimer = 1.3;
    this.combo = 0;
    this.shakeTime = 0.3;
    this.spawnExplosion(p.x, p.y, '#fb7185', 18);
    this.addFloatingText(p.x + 15, p.y - 26, 'OUCH!', '#fb7185', 18);

    if (p.hp <= 0) {
      this.status = 'gameover';
      this.callbacks.onSound?.('gameover');
      this.callbacks.onGameOver?.(this.score);
    } else {
      this.callbacks.onSound?.('rowAdd');
    }

    this.emitState();
  }

  collectPowerup(pu) {
    const p = this.player;
    if (pu.type === 'shield') {
      p.shield = true;
      this.addFloatingText(p.x + 20, p.y - 30, 'GOLDEN PLUNGER SHIELD!', '#38bdf8', 15);
    } else if (pu.type === 'spread') {
      p.spreadTimer = 8.0;
      this.addFloatingText(p.x + 20, p.y - 30, 'TRIPLE LASER ROLL!', '#fde047', 16);
    } else if (pu.type === 'charge') {
      this.beamCharge = Math.min(100, this.beamCharge + 45);
      this.addFloatingText(p.x + 20, p.y - 30, 'FLUSH BEAM +45%!', '#34d399', 16);
    }
    this.score += 50;
    this.callbacks.onSound?.('drop', 2);
    this.emitState();
  }

  spawnWaveEnemy() {
    // Spawn a TV-Man Boss once every 2 waves if no boss is currently alive
    const hasBoss = this.enemies.some((e) => e.type === 'tvboss');
    if (this.wave >= 2 && this.wave % 2 === 0 && this.bossSpawnedForWave < this.wave && !hasBoss) {
      this.bossSpawnedForWave = this.wave;
      this.enemies.push(createEnemy('tvboss', this.wave, CANVAS_HEIGHT / 2));
      this.addFloatingText(CANVAS_WIDTH / 2, 130, 'WARNING: TV-MAN BOSS!', '#c084fc', 22);
      return;
    }

    const roll = Math.random();
    const type = roll < 0.62 ? 'cameraman' : 'speakerman';
    this.enemies.push(createEnemy(type, this.wave));
  }

  update(dt) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.time += safeDt;

    if (this.status !== 'playing') return;

    this.scrollOffset = (this.scrollOffset + 75 * safeDt) % CANVAS_WIDTH;

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - safeDt);
    if (this.comboTimer > 0) {
      this.comboTimer -= safeDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.emitState();
      }
    }

    const p = this.player;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - safeDt);
    if (p.spreadTimer > 0) p.spreadTimer = Math.max(0, p.spreadTimer - safeDt);
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - safeDt);

    // Move player via keyboard OR smooth pointer/touch drag
    let vx = 0;
    let vy = 0;
    if (this.input.left) vx -= 1;
    if (this.input.right) vx += 1;
    if (this.input.up) vy -= 1;
    if (this.input.down) vy += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      const clamped = clampPlayerPosition(
        p.x + (vx / len) * PLAYER_SPEED * safeDt,
        p.y + (vy / len) * PLAYER_SPEED * safeDt,
        p.width,
        p.height
      );
      p.x = clamped.x;
      p.y = clamped.y;
    } else if (this.input.pointerTarget) {
      const lerp = Math.min(1, safeDt * 14);
      const clamped = clampPlayerPosition(
        p.x + (this.input.pointerTarget.x - p.x) * lerp,
        p.y + (this.input.pointerTarget.y - p.y) * lerp,
        p.width,
        p.height
      );
      p.x = clamped.x;
      p.y = clamped.y;
    }

    // Automatic golden eye-laser firing (pauses while giant Hyper-Beam is firing)
    if (this.beamActiveTimer > 0) {
      this.beamActiveTimer = Math.max(0, this.beamActiveTimer - safeDt);
      const beamBox = {
        x: p.x + 26 + (CANVAS_WIDTH - p.x) / 2,
        y: p.y - 8,
        width: CANVAS_WIDTH - p.x,
        height: 62,
      };

      // Clear enemy bullets inside the giant beam
      for (let i = this.enemyShots.length - 1; i >= 0; i -= 1) {
        if (boxesOverlap(beamBox, this.enemyShots[i])) {
          this.enemyShots.splice(i, 1);
        }
      }

      // Melt enemies inside the beam continuously
      for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
        const en = this.enemies[i];
        if (boxesOverlap(beamBox, en)) {
          en.hp -= 16 * safeDt;
          en.hitFlash = 0.08;
          if (Math.random() < 0.35) {
            this.spawnExplosion(en.x - 10, en.y, '#fde047', 2);
          }
          if (en.hp <= 0) {
            this.enemies.splice(i, 1);
            this.handleEnemyDefeated(en);
          }
        }
      }
    } else {
      p.fireTimer -= safeDt;
      const cadence = p.spreadTimer > 0 ? 0.24 : 0.28;
      if (p.fireTimer <= 0) {
        p.fireTimer = cadence;
        this.firePlayerLaser();
      }
    }

    // Spawn enemies
    this.spawnTimer -= safeDt;
    if (this.spawnTimer <= 0) {
      this.spawnWaveEnemy();
      this.spawnTimer = Math.max(0.55, 1.38 - (this.wave - 1) * 0.09);
    }

    // Update player lasers
    for (let i = this.playerLasers.length - 1; i >= 0; i -= 1) {
      const l = this.playerLasers[i];
      l.x += l.vx * safeDt;
      l.y += l.vy * safeDt;

      if (l.x > CANVAS_WIDTH + 30 || l.y < -20 || l.y > CANVAS_HEIGHT + 20) {
        this.playerLasers.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = this.enemies.length - 1; j >= 0; j -= 1) {
        const en = this.enemies[j];
        if (boxesOverlap(l, en)) {
          en.hp -= l.damage;
          en.hitFlash = 0.1;
          hit = true;
          this.spawnExplosion(l.x, l.y, '#fde047', 4);
          if (en.hp <= 0) {
            this.enemies.splice(j, 1);
            this.handleEnemyDefeated(en);
          }
          break;
        }
      }
      if (hit) {
        this.playerLasers.splice(i, 1);
      }
    }

    // Update enemies
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const en = this.enemies[i];
      if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - safeDt);
      en.phase += safeDt * (en.type === 'tvboss' ? 1.8 : 2.8);

      if (en.type === 'tvboss') {
        if (en.x > en.targetX) {
          en.x -= en.speed * 1.4 * safeDt;
        }
        en.y = CANVAS_HEIGHT / 2 + Math.sin(en.phase) * 125;
      } else {
        en.x -= en.speed * safeDt;
        en.y = en.baseY + Math.sin(en.phase) * (en.type === 'speakerman' ? 42 : 24);
        en.y = Math.max(66, Math.min(CANVAS_HEIGHT - 36, en.y));
      }

      // Enemy firing
      en.fireTimer -= safeDt;
      if (en.fireTimer <= 0 && en.x < CANVAS_WIDTH - 24 && en.x > p.x + 40) {
        en.fireTimer = en.fireRate;
        if (en.type === 'tvboss') {
          for (const dy of [-95, 0, 95]) {
            this.enemyShots.push({
              x: en.x - 32,
              y: en.y,
              vx: -245,
              vy: dy,
              width: 16,
              height: 16,
              kind: 'tv',
            });
          }
        } else if (en.type === 'speakerman') {
          this.enemyShots.push({
            x: en.x - 20,
            y: en.y,
            vx: -255,
            vy: 0,
            width: 18,
            height: 18,
            kind: 'sound',
          });
        } else {
          const dx = p.x - en.x;
          const dy = p.y - en.y;
          const dist = Math.hypot(dx, dy) || 1;
          this.enemyShots.push({
            x: en.x - 18,
            y: en.y - 4,
            vx: (dx / dist) * 235,
            vy: (dy / dist) * 235,
            width: 12,
            height: 12,
            kind: 'flash',
          });
        }
      }

      // Collision with player
      if (boxesOverlap(p, en)) {
        this.damagePlayer();
        if (en.type !== 'tvboss') {
          this.spawnExplosion(en.x, en.y, '#fb7185', 10);
          this.enemies.splice(i, 1);
          continue;
        }
      }

      if (en.x < -60) {
        this.enemies.splice(i, 1);
      }
    }

    // Update enemy projectiles
    for (let i = this.enemyShots.length - 1; i >= 0; i -= 1) {
      const shot = this.enemyShots[i];
      shot.x += shot.vx * safeDt;
      shot.y += shot.vy * safeDt;

      if (shot.x < -30 || shot.x > CANVAS_WIDTH + 30 || shot.y < -30 || shot.y > CANVAS_HEIGHT + 30) {
        this.enemyShots.splice(i, 1);
        continue;
      }

      if (boxesOverlap(p, shot)) {
        this.enemyShots.splice(i, 1);
        this.damagePlayer();
      }
    }

    // Update power-ups
    for (let i = this.powerups.length - 1; i >= 0; i -= 1) {
      const pu = this.powerups[i];
      pu.bobPhase += safeDt * 4;
      pu.x += pu.vx * safeDt;
      pu.y += Math.sin(pu.bobPhase) * 24 * safeDt;

      if (boxesOverlap(p, pu)) {
        this.powerups.splice(i, 1);
        this.collectPowerup(pu);
        continue;
      }
      if (pu.x < -30) {
        this.powerups.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life -= safeDt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * safeDt;
      pt.y += pt.vy * safeDt;
      pt.vx *= 0.95;
      pt.vy *= 0.95;
    }

    // Update floating comic callouts
    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= safeDt;
      ft.y -= 34 * safeDt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  getSnapshot() {
    return {
      score: this.score,
      wave: this.wave,
      defeated: this.defeated,
      combo: this.combo,
      hp: this.player.hp,
      shield: this.player.shield,
      beamCharge: Math.round(this.beamCharge),
      beamReady: this.beamCharge >= 100 && this.beamActiveTimer <= 0,
      status: this.status,
    };
  }

  emitState() {
    this.callbacks.onStateChange?.(this.getSnapshot());
  }
}

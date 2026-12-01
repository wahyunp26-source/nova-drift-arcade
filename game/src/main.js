// Nova Drift — game loop, states, collisions, scoring and deterministic shot mode.
import { GAME_CONFIG as CFG, PALETTE, waveSpec } from './config.js';
import { createRng, randomRange } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createShip, spawnOrb, spawnShard, spawnSmallShard, spawnPickup,
  spawnParticles, spawnFloatingText, updateParticles, updateFloatingTexts,
} from './entities.js';
import { createWaveState, startWave, updateWaveSpawning, waveIsCleared } from './waves.js';
import {
  createStarfield, drawBackground, drawShip, drawOrb, drawShard, drawPickup,
  drawParticles, drawFloatingTexts, drawHud, drawTitle, drawPaused,
  drawGameOver, drawWaveBanner,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.width;
canvas.height = CFG.height;

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
const rng = shotMode ? createRng(seed) : createRng((Math.random() * 1e9) | 0);

const input = createInput(canvas);
const audio = createAudio();
const stars = createStarfield(createRng(20261201), 190);

const state = {
  screen: 'title',
  score: 0,
  best: loadBest(),
  lives: CFG.startLives,
  wave: 1,
  combo: 0,
  comboTimer: 0,
  overdrive: 0,
  shield: false,
  dashCooldown: 0,
  time: 0,
  shake: 0,
  banner: '',
  bannerAlpha: 0,
  bannerTimer: 0,
  waveClearTimer: 0,
};

const ship = createShip();
const waveState = createWaveState();
const world = {
  orbs: [],
  shards: [],
  pickups: [],
  particles: [],
  texts: [],
  pickupDropped: false,
};

function loadBest() {
  try {
    return Number(window.localStorage.getItem('nova-drift-best') || '0') || 0;
  } catch (err) {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem('nova-drift-best', String(state.best));
  } catch (err) {
    // Storage may be unavailable; the best score is cosmetic.
  }
}

function showBanner(text) {
  state.banner = text;
  state.bannerAlpha = 1;
  state.bannerTimer = 1.6;
}

function startGame() {
  state.screen = 'playing';
  state.score = 0;
  state.lives = CFG.startLives;
  state.wave = 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.overdrive = 0;
  state.shield = false;
  state.dashCooldown = 0;
  state.shake = 0;
  world.orbs.length = 0;
  world.shards.length = 0;
  world.pickups.length = 0;
  world.particles.length = 0;
  world.texts.length = 0;
  world.pickupDropped = false;
  ship.x = CFG.width / 2;
  ship.y = CFG.height * 0.72;
  ship.vx = 0;
  ship.vy = 0;
  ship.invuln = 1;
  ship.shield = false;
  startWave(waveState, 1, rng);
  showBanner('WAVE 1');
  audio.unlock();
  audio.wave();
}

function gameOver() {
  state.screen = 'over';
  if (state.score > state.best) {
    state.best = state.score;
    saveBest();
  }
  spawnParticles(world.particles, ship.x, ship.y, PALETTE.ship, 60, 320);
  audio.gameOver();
}

function loseLife() {
  if (ship.invuln > 0 || state.screen !== 'playing') return;
  if (state.shield || ship.shield) {
    state.shield = false;
    ship.shield = false;
    ship.invuln = CFG.hitInvuln;
    spawnParticles(world.particles, ship.x, ship.y, PALETTE.shield, 30, 240);
    spawnFloatingText(world.texts, ship.x, ship.y - 40, 'SHIELD!', PALETTE.shield);
    audio.hit();
    return;
  }
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.shake = 14;
  ship.invuln = CFG.hitInvuln;
  spawnParticles(world.particles, ship.x, ship.y, PALETTE.danger, 46, 300);
  audio.hit();
  if (state.lives <= 0) gameOver();
}

function addScore(base, x, y, label) {
  const mult = state.combo > 0 ? state.combo : 1;
  const over = state.overdrive > 0 ? CFG.overdriveMult : 1;
  const gained = base * mult * over;
  state.score += gained;
  if (label) spawnFloatingText(world.texts, x, y, label + ' +' + gained, over > 1 ? PALETTE.overdrive : PALETTE.text);
  return gained;
}

function collectOrb(orb) {
  state.combo = Math.min(CFG.comboMax, state.combo + 1);
  state.comboTimer = CFG.comboWindow;
  addScore(CFG.orbScore, orb.x, orb.y - 14, 'LUMEN');
  spawnParticles(world.particles, orb.x, orb.y, PALETTE.orb, 10, 160);
  audio.pickup(state.combo);
}

function collectPickup(pickup) {
  if (pickup.type === 'shield') {
    state.shield = true;
    ship.shield = true;
    spawnFloatingText(world.texts, pickup.x, pickup.y - 20, 'SHIELD UP!', PALETTE.shield);
  } else if (pickup.type === 'overdrive') {
    state.overdrive = CFG.overdriveTime;
    spawnFloatingText(world.texts, pickup.x, pickup.y - 20, 'OVERDRIVE 2x!', PALETTE.overdrive);
  } else {
    state.lives = Math.min(CFG.maxLives, state.lives + 1);
    spawnFloatingText(world.texts, pickup.x, pickup.y - 20, '+1 LIFE!', PALETTE.heart);
  }
  spawnParticles(world.particles, pickup.x, pickup.y, PALETTE.orb, 16, 200);
  audio.powerup();
}

function updateShip(dt) {
  const accel = CFG.shipAccel;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= accel;
  if (input.right) ax += accel;
  if (input.up) ay -= accel;
  if (input.down) ay += accel;

  // Mouse steering: ease toward the pointer when it moved recently.
  if (input.mouseActive && input.mouseX !== null && !input.left && !input.right && !input.up && !input.down) {
    const dx = input.mouseX - ship.x;
    const dy = input.mouseY - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      ax = (dx / dist) * accel * 0.85;
      ay = (dy / dist) * accel * 0.85;
    }
  }

  if (ship.dashTime > 0) {
    ship.dashTime -= dt;
    ship.vx = ship.dashDirX * CFG.dashSpeed;
    ship.vy = ship.dashDirY * CFG.dashSpeed;
  } else {
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    const drag = Math.exp(-CFG.shipDrag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > CFG.shipMaxSpeed) {
      ship.vx = (ship.vx / speed) * CFG.shipMaxSpeed;
      ship.vy = (ship.vy / speed) * CFG.shipMaxSpeed;
    }
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(CFG.width - 20, ship.x));
  ship.y = Math.max(84, Math.min(CFG.height - 20, ship.y));

  if (Math.hypot(ship.vx, ship.vy) > 30) {
    ship.angle = Math.atan2(ship.vy, ship.vx) + Math.PI / 2;
  }

  // Trail puffs.
  if (Math.hypot(ship.vx, ship.vy) > 60 && Math.random() < 0.6) {
    world.particles.push({
      x: ship.x - Math.sin(ship.angle) * 14,
      y: ship.y + Math.cos(ship.angle) * 14,
      vx: -ship.vx * 0.08,
      vy: -ship.vy * 0.08,
      life: 0.35,
      maxLife: 0.35,
      size: 3,
      color: PALETTE.trail,
    });
  }

  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.dashCooldown > 0) ship.dashCooldown -= dt;
  state.dashCooldown = Math.max(0, ship.dashCooldown);

  if ((input.dash || input.consume('Space')) && ship.dashCooldown <= 0 && ship.dashTime <= 0) {
    input.dash = false;
    const len = Math.hypot(ship.vx, ship.vy);
    if (len > 40) {
      ship.dashDirX = ship.vx / len;
      ship.dashDirY = ship.vy / len;
    } else {
      ship.dashDirX = 0;
      ship.dashDirY = -1;
    }
    ship.dashTime = CFG.dashTime;
    ship.dashCooldown = CFG.dashCooldown;
    ship.invuln = Math.max(ship.invuln, CFG.dashInvuln);
    spawnParticles(world.particles, ship.x, ship.y, PALETTE.ship, 12, 200);
    audio.dash();
  }
}

function updateWorld(dt) {
  updateWaveSpawning(waveState, world, rng, dt);

  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const o = world.orbs[i];
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.y > CFG.height + 30) world.orbs.splice(i, 1);
  }

  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    s.rot += s.rotSpeed * dt;
    if (s.kind === 'weaver') {
      s.x += (s.baseVx + Math.sin(state.time * 3 + s.phase) * 130) * dt;
    } else {
      s.x += s.vx * dt;
    }
    s.y += s.vy * dt;
    if (s.kind === 'splitter' && !s.split && s.y > CFG.height * 0.6) {
      s.split = true;
      for (const dir of [-1, 0, 1]) {
        world.shards.push(spawnSmallShard(s, rng, dir));
      }
      spawnParticles(world.particles, s.x, s.y, PALETTE.shard, 14, 180);
    }
    if (s.y > CFG.height + 50 || s.x < -60 || s.x > CFG.width + 60) {
      world.shards.splice(i, 1);
    }
  }

  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const p = world.pickups[i];
    p.y += p.vy * dt;
    p.pulse += dt;
    if (p.y > CFG.height + 30) world.pickups.splice(i, 1);
  }

  updateParticles(world.particles, dt);
  updateFloatingTexts(world.texts, dt);

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  if (state.overdrive > 0) state.overdrive -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    state.bannerAlpha = Math.max(0, state.bannerTimer / 1.6);
  }

  checkCollisions();

  if (waveIsCleared(waveState, world) && state.screen === 'playing') {
    state.waveClearTimer += dt;
    if (state.waveClearTimer > 1.2) {
      const bonus = CFG.waveClearBonus * state.wave;
      state.score += bonus;
      spawnFloatingText(world.texts, CFG.width / 2, CFG.height / 2, 'WAVE BONUS +' + bonus, PALETTE.orb);
      state.wave += 1;
      state.waveClearTimer = 0;
      world.pickupDropped = false;
      startWave(waveState, state.wave, rng);
      showBanner(state.wave % CFG.surgeEvery === 0 ? '⚠ SURGE — WAVE ' + state.wave + ' ⚠' : 'WAVE ' + state.wave);
      audio.wave();
    }
  } else {
    state.waveClearTimer = 0;
  }
}

function checkCollisions() {
  const shipR = ship.radius;
  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const o = world.orbs[i];
    if (Math.hypot(o.x - ship.x, o.y - ship.y) < o.radius + shipR + 4) {
      world.orbs.splice(i, 1);
      collectOrb(o);
    }
  }
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const p = world.pickups[i];
    if (Math.hypot(p.x - ship.x, p.y - ship.y) < p.radius + shipR + 4) {
      world.pickups.splice(i, 1);
      collectPickup(p);
    }
  }
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d < s.radius + shipR - 4) {
      world.shards.splice(i, 1);
      spawnParticles(world.particles, s.x, s.y, PALETTE.shard, 18, 220);
      loseLife();
    } else if (!s.grazed && d < s.radius + CFG.grazeRadius) {
      s.grazed = true;
      state.combo = Math.min(CFG.comboMax, state.combo + 1);
      state.comboTimer = CFG.comboWindow;
      addScore(CFG.grazeScore, s.x, s.y - 20, 'GRAZE');
      audio.graze();
    }
  }
}

function render() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, stars, state.time);
  for (const o of world.orbs) drawOrb(ctx, o, state.time);
  for (const p of world.pickups) drawPickup(ctx, p, state.time);
  for (const s of world.shards) drawShard(ctx, s);
  if (state.screen !== 'title') drawShip(ctx, ship, state.time);
  drawParticles(ctx, world.particles);
  drawFloatingTexts(ctx, world.texts);
  ctx.restore();

  if (state.screen === 'title') {
    drawTitle(ctx, state.best);
  } else {
    drawHud(ctx, {
      score: state.score,
      lives: state.lives,
      wave: state.wave,
      combo: state.combo,
      comboTimer: state.comboTimer,
      overdrive: Math.max(0, state.overdrive),
      shield: state.shield,
      dashCooldown: state.dashCooldown,
      surge: waveState.surge,
    });
    drawWaveBanner(ctx, state.banner, state.bannerAlpha);
    if (state.screen === 'paused') drawPaused(ctx);
    if (state.screen === 'over') drawGameOver(ctx, state);
  }
}

function handleKeys() {
  if (input.consume('Enter')) {
    audio.unlock();
    if (state.screen === 'title' || state.screen === 'over') startGame();
  }
  if (input.consume('KeyR')) {
    if (state.screen === 'playing' || state.screen === 'paused' || state.screen === 'over') startGame();
  }
  if (input.consume('KeyP')) {
    if (state.screen === 'playing') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'playing';
  }
  if (input.consume('KeyM')) {
    audio.unlock();
    audio.toggleMute();
  }
}

// ---- Deterministic shot mode: fixed states for screenshots. ----
function setupShot() {
  const shotRng = createRng(seed * 7919 + 13);
  if (shotMode === 'start') {
    state.screen = 'title';
    state.best = 4860;
    ship.x = CFG.width / 2;
    ship.y = CFG.height * 0.72;
    for (let i = 0; i < 7; i++) world.orbs.push(spawnOrb(shotRng, 1));
    for (let i = 0; i < 4; i++) world.shards.push(spawnShard(shotRng, 1, 1, 'drifter'));
    return;
  }
  if (shotMode === 'play' || shotMode === 'surge') {
    const isSurge = shotMode === 'surge';
    state.screen = 'playing';
    state.wave = isSurge ? 5 : 3;
    state.score = isSurge ? 3120 : 1240;
    state.lives = 3;
    state.combo = 4;
    state.comboTimer = 3.2;
    state.overdrive = isSurge ? 7 : 0;
    state.shield = isSurge;
    ship.shield = isSurge;
    ship.x = CFG.width / 2 - 40;
    ship.y = CFG.height * 0.62;
    startWave(waveState, state.wave, shotRng);
    waveState.surge = isSurge;
    const orbCount = isSurge ? 10 : 9;
    const shardCount = isSurge ? 16 : 8;
    for (let i = 0; i < orbCount; i++) {
      const o = spawnOrb(shotRng, state.wave);
      o.y = randomRange(shotRng, 120, 560);
      o.x = randomRange(shotRng, 80, CFG.width - 80);
      world.orbs.push(o);
    }
    for (let i = 0; i < shardCount; i++) {
      const kind = i % 4 === 0 ? 'splitter' : i % 3 === 0 ? 'weaver' : 'drifter';
      const s = spawnShard(shotRng, state.wave, 1, kind);
      s.y = randomRange(shotRng, 90, 480);
      s.x = randomRange(shotRng, 70, CFG.width - 70);
      world.shards.push(s);
    }
    if (isSurge) {
      world.pickups.push(spawnPickup(shotRng, CFG.width * 0.72, 300));
      world.pickups[0].type = 'overdrive';
      spawnParticles(world.particles, ship.x + 120, ship.y - 40, PALETTE.orb, 14, 160);
    }
    spawnParticles(world.particles, ship.x - 90, ship.y + 30, PALETTE.orb, 10, 140);
    spawnFloatingText(world.texts, ship.x + 60, ship.y - 60, 'LUMEN +40', PALETTE.orb);
    return;
  }
  if (shotMode === 'end') {
    state.screen = 'over';
    state.score = 4860;
    state.best = 4860;
    state.wave = 7;
    state.lives = 0;
    spawnParticles(world.particles, CFG.width / 2, CFG.height * 0.6, PALETTE.danger, 30, 240);
    return;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  input.tick(dt);
  handleKeys();
  if (state.screen === 'playing') {
    updateShip(dt);
    updateWorld(dt);
  } else {
    updateParticles(world.particles, dt);
    updateFloatingTexts(world.texts, dt);
  }
  render();
  requestAnimationFrame(frame);
}

if (shotMode) {
  setupShot();
  // Render one deterministic frame immediately so screenshots are stable.
  render();
  // Keep the loop running so the canvas stays live, but freeze gameplay motion.
  state.time = 12.5;
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}

// Expose a tiny debug handle for play-testing.
window.__novaDrift = { state, ship, world, startGame };

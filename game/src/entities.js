// Nova Drift — entities: ship, lumen orbs, void shards, pickups, particles, floating text.
import { GAME_CONFIG as CFG, PALETTE } from './config.js';
import { randomRange, randomPick } from './random.js';

export function createShip() {
  return {
    x: CFG.width / 2,
    y: CFG.height * 0.72,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CFG.shipRadius,
    invuln: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    shield: false,
    trail: [],
  };
}

export function spawnOrb(rng, wave) {
  return {
    kind: 'orb',
    x: randomRange(rng, 50, CFG.width - 50),
    y: randomRange(rng, -40, -10),
    vx: randomRange(rng, -12, 12),
    vy: CFG.orbFallSpeed + wave * 4 + randomRange(rng, 0, 30),
    radius: 11,
    pulse: randomRange(rng, 0, Math.PI * 2),
    value: 1,
  };
}

export function spawnShard(rng, wave, speedMult, forceKind) {
  const kinds = ['drifter', 'weaver', 'splitter'];
  const kind = forceKind || randomPick(rng, kinds);
  const base = {
    kind,
    x: randomRange(rng, 60, CFG.width - 60),
    y: randomRange(rng, -60, -20),
    vx: randomRange(rng, -40, 40),
    vy: (CFG.shardBaseSpeed + wave * 9) * speedMult * randomRange(rng, 0.85, 1.2),
    radius: kind === 'splitter' ? 26 : randomRange(rng, 15, 24),
    rot: randomRange(rng, 0, Math.PI * 2),
    rotSpeed: randomRange(rng, -1.6, 1.6),
    grazed: false,
    split: false,
    seed: rng(),
    phase: randomRange(rng, 0, Math.PI * 2),
    spikes: 7 + Math.floor(rng() * 3),
  };
  if (kind === 'weaver') base.baseVx = base.vx;
  return base;
}

export function spawnSmallShard(parent, rng, dir) {
  return {
    kind: 'drifter',
    x: parent.x,
    y: parent.y,
    vx: dir * randomRange(rng, 60, 140),
    vy: parent.vy * randomRange(rng, 0.7, 1.1),
    radius: 11,
    rot: randomRange(rng, 0, Math.PI * 2),
    rotSpeed: randomRange(rng, -3, 3),
    grazed: false,
    split: true,
    seed: rng(),
    phase: 0,
    spikes: 6,
  };
}

export const PICKUP_TYPES = ['shield', 'overdrive', 'heart'];

export function spawnPickup(rng, x, y) {
  const roll = rng();
  const type = roll < 0.4 ? 'shield' : roll < 0.8 ? 'overdrive' : 'heart';
  return {
    kind: 'pickup',
    type,
    x,
    y,
    vx: 0,
    vy: 46,
    radius: 16,
    pulse: 0,
  };
}

export function spawnParticles(list, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    list.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 2 + Math.random() * 4,
      color,
    });
  }
  for (const p of list) p.maxLife = p.life;
}

export function spawnFloatingText(list, x, y, text, color) {
  list.push({ x, y, text, color: color || PALETTE.text, life: 1.1, maxLife: 1.1 });
}

export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) list.splice(i, 1);
  }
}

export function updateFloatingTexts(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    t.y -= 42 * dt;
    t.life -= dt;
    if (t.life <= 0) list.splice(i, 1);
  }
}

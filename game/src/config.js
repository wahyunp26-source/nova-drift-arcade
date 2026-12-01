// Nova Drift — tuning constants. One place for every number that shapes play.
export const GAME_CONFIG = {
  width: 1280,
  height: 720,
  shipRadius: 16,
  shipAccel: 2600,
  shipMaxSpeed: 460,
  shipDrag: 3.2,
  dashSpeed: 900,
  dashTime: 0.18,
  dashCooldown: 1.0,
  dashInvuln: 0.35,
  hitInvuln: 2.0,
  startLives: 3,
  maxLives: 5,
  orbScore: 10,
  grazeScore: 5,
  grazeRadius: 52,
  waveClearBonus: 100,
  comboWindow: 4.0,
  comboMax: 8,
  overdriveTime: 10,
  overdriveMult: 2,
  orbFallSpeed: 55,
  shardBaseSpeed: 110,
  waveDuration: 26,
  surgeEvery: 5,
};

export const WAVE_TABLE = [
  { orbs: 10, shards: 6, speed: 1.0, weavers: 0, splitters: 0 },
  { orbs: 12, shards: 9, speed: 1.1, weavers: 2, splitters: 0 },
  { orbs: 14, shards: 12, speed: 1.2, weavers: 3, splitters: 1 },
  { orbs: 16, shards: 15, speed: 1.35, weavers: 4, splitters: 2 },
  { orbs: 18, shards: 26, speed: 1.5, weavers: 6, splitters: 3 },
  { orbs: 18, shards: 18, speed: 1.55, weavers: 6, splitters: 3 },
  { orbs: 20, shards: 22, speed: 1.7, weavers: 8, splitters: 4 },
  { orbs: 22, shards: 26, speed: 1.85, weavers: 9, splitters: 5 },
];

export function waveSpec(wave) {
  if (wave <= WAVE_TABLE.length) return WAVE_TABLE[wave - 1];
  const last = WAVE_TABLE[WAVE_TABLE.length - 1];
  const extra = wave - WAVE_TABLE.length;
  return {
    orbs: Math.min(30, last.orbs + extra),
    shards: Math.min(44, last.shards + extra * 2),
    speed: Math.min(2.6, last.speed + extra * 0.12),
    weavers: Math.min(14, last.weavers + extra),
    splitters: Math.min(8, last.splitters + extra),
  };
}

export const PALETTE = {
  bgTop: '#0b1030',
  bgMid: '#141a4d',
  bgBottom: '#05060f',
  nebulaA: 'rgba(124, 58, 237, 0.20)',
  nebulaB: 'rgba(14, 165, 233, 0.16)',
  nebulaC: 'rgba(236, 72, 153, 0.12)',
  orb: '#fde047',
  orbGlow: 'rgba(253, 224, 71, 0.55)',
  shard: '#f472b6',
  shardEdge: '#fb7185',
  shardCore: '#881337',
  ship: '#67e8f9',
  shipGlow: 'rgba(103, 232, 249, 0.6)',
  trail: 'rgba(103, 232, 249, 0.35)',
  text: '#f8fafc',
  dim: '#94a3b8',
  accent: '#a78bfa',
  danger: '#fb7185',
  heart: '#fb7185',
  shield: '#38bdf8',
  overdrive: '#fbbf24',
};

// Nova Drift — wave spawning, shard patterns and difficulty escalation.
import { GAME_CONFIG as CFG, waveSpec } from './config.js';
import { spawnOrb, spawnShard, spawnPickup } from './entities.js';

export function createWaveState() {
  return {
    wave: 1,
    orbsToSpawn: 0,
    shardsToSpawn: 0,
    weaversToSpawn: 0,
    splittersToSpawn: 0,
    spawnTimer: 0,
    orbTimer: 0,
    waveTime: 0,
    surge: false,
    cleared: false,
  };
}

export function startWave(waveState, wave, rng) {
  const spec = waveSpec(wave);
  waveState.wave = wave;
  waveState.surge = wave % CFG.surgeEvery === 0;
  waveState.orbsToSpawn = spec.orbs;
  waveState.shardsToSpawn = spec.shards;
  waveState.weaversToSpawn = spec.weavers;
  waveState.splittersToSpawn = spec.splitters;
  waveState.spawnTimer = 0;
  waveState.orbTimer = 0;
  waveState.waveTime = 0;
  waveState.cleared = false;
  return spec;
}

export function updateWaveSpawning(waveState, world, rng, dt) {
  const spec = waveSpec(waveState.wave);
  waveState.waveTime += dt;
  waveState.spawnTimer -= dt;
  waveState.orbTimer -= dt;

  const interval = waveState.surge ? 0.28 : Math.max(0.45, 0.9 - waveState.wave * 0.05);
  if (waveState.spawnTimer <= 0 && (waveState.shardsToSpawn > 0 || waveState.weaversToSpawn > 0 || waveState.splittersToSpawn > 0)) {
    waveState.spawnTimer = interval;
    let kind = 'drifter';
    if (waveState.splittersToSpawn > 0 && rng() < 0.25) {
      kind = 'splitter';
      waveState.splittersToSpawn--;
    } else if (waveState.weaversToSpawn > 0 && rng() < 0.4) {
      kind = 'weaver';
      waveState.weaversToSpawn--;
    } else if (waveState.shardsToSpawn > 0) {
      waveState.shardsToSpawn--;
    } else if (waveState.weaversToSpawn > 0) {
      kind = 'weaver';
      waveState.weaversToSpawn--;
    } else {
      kind = 'splitter';
      waveState.splittersToSpawn--;
    }
    const mult = spec.speed * (waveState.surge ? 1.25 : 1);
    world.shards.push(spawnShard(rng, waveState.wave, mult, kind));
    // Surge storms sometimes drop a shard pair for extra pressure.
    if (waveState.surge && rng() < 0.35) {
      world.shards.push(spawnShard(rng, waveState.wave, mult, 'drifter'));
    }
  }

  if (waveState.orbTimer <= 0 && waveState.orbsToSpawn > 0) {
    waveState.orbTimer = 0.55;
    waveState.orbsToSpawn--;
    world.orbs.push(spawnOrb(rng, waveState.wave));
  }

  // A rare pickup drifts in roughly every other wave.
  if (waveState.waveTime > 8 && !world.pickupDropped && rng() < dt * 0.06) {
    world.pickupDropped = true;
    const x = 80 + rng() * (CFG.width - 160);
    world.pickups.push(spawnPickup(rng, x, -20));
  }
}

export function waveIsCleared(waveState, world) {
  return (
    waveState.orbsToSpawn <= 0 &&
    waveState.shardsToSpawn <= 0 &&
    waveState.weaversToSpawn <= 0 &&
    waveState.splittersToSpawn <= 0 &&
    world.shards.length === 0 &&
    world.orbs.length === 0
  );
}

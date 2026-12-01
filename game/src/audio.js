// Nova Drift — synthesized WebAudio bleeps only. No audio assets.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    enabled: false,
  };

  audio.unlock = function unlock() {
    if (audio.enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio.ctx = new AC();
      audio.enabled = true;
    } catch (err) {
      audio.enabled = false;
    }
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.enabled || audio.muted || !audio.ctx) return;
    try {
      const now = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(vol || 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(audio.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (err) {
      // Audio is cosmetic; never break the game.
    }
  }

  audio.pickup = function pickup(combo) {
    const base = 520 + Math.min(combo, 8) * 45;
    tone(base, 0.12, 'sine', 0.14, base * 1.5);
  };

  audio.graze = function graze() {
    tone(1400, 0.08, 'triangle', 0.06, 2100);
  };

  audio.hit = function hit() {
    tone(160, 0.35, 'sawtooth', 0.2, 45);
    tone(90, 0.3, 'square', 0.12, 40);
  };

  audio.wave = function wave() {
    tone(392, 0.12, 'triangle', 0.12);
    setTimeout(() => tone(523, 0.12, 'triangle', 0.12), 110);
    setTimeout(() => tone(659, 0.2, 'triangle', 0.14), 220);
  };

  audio.gameOver = function gameOver() {
    tone(440, 0.25, 'sawtooth', 0.14, 330);
    setTimeout(() => tone(330, 0.25, 'sawtooth', 0.14, 220), 240);
    setTimeout(() => tone(220, 0.5, 'sawtooth', 0.16, 70), 480);
  };

  audio.dash = function dash() {
    tone(300, 0.14, 'sine', 0.08, 900);
  };

  audio.powerup = function powerup() {
    tone(660, 0.1, 'square', 0.08, 990);
    setTimeout(() => tone(990, 0.16, 'square', 0.08, 1320), 90);
  };

  return audio;
}

// audio.js — tiny synthesized sound effects, no audio files.
// One job: make a blip for each game event through WebAudio.

let ctx = null;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const a = ac();
  if (!a) return;
  try {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur);
  } catch { /* sound is decoration; never break the game */ }
}

export function sfx(name) {
  if (name === 'chop') tone(180, 0.09, 'square', 0.05, 90);
  else if (name === 'pickup') tone(660, 0.08, 'sine', 0.07, 990);
  else if (name === 'craft') { tone(440, 0.1, 'sine', 0.07, 660); setTimeout(() => tone(660, 0.12, 'sine', 0.07, 880), 90); }
  else if (name === 'hurt') tone(140, 0.2, 'sawtooth', 0.09, 70);
  else if (name === 'kill') tone(320, 0.15, 'square', 0.06, 120);
  else if (name === 'deny') tone(110, 0.12, 'square', 0.05, 90);
  else if (name === 'eat') tone(520, 0.07, 'sine', 0.06, 700);
  else if (name === 'night') tone(220, 0.4, 'sine', 0.05, 110);
}

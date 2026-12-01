// enemies.js — ember wolves: night hunters that stalk the player.
// One job: spawn, chase, bite, and die.

import { inLake } from './world.js';

export function makeWolf(x, y, day) {
  return {
    x, y, r: 15, hp: 30 + day * 4, maxHp: 30 + day * 4,
    speed: 148 + Math.min(42, day * 6),
    biteCooldown: 0, flash: 0, state: 'stalk', wanderT: 0, wx: x, wy: y,
  };
}

export function spawnNightWolves(game, rnd) {
  const count = 2 + game.day;
  for (let i = 0; i < count; i++) {
    const ang = rnd() * Math.PI * 2;
    const dist = 420 + rnd() * 260;
    const x = Math.max(80, Math.min(2320, game.player.x + Math.cos(ang) * dist));
    const y = Math.max(80, Math.min(1720, game.player.y + Math.sin(ang) * dist));
    game.wolves.push(makeWolf(x, y, game.day));
  }
}

export function updateWolves(game, dt) {
  const p = game.player;
  for (const w of game.wolves) {
    w.biteCooldown = Math.max(0, w.biteCooldown - dt);
    w.flash = Math.max(0, w.flash - dt * 4);
    const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy) || 1;
    // Wolves keep their distance from a lit campfire.
    let fx = 0, fy = 0, scared = false;
    for (const f of game.fires) {
      const fdx = w.x - f.x, fdy = w.y - f.y, fd = Math.hypot(fdx, fdy) || 1;
      if (fd < 190) { fx += (fdx / fd) * 130; fy += (fdy / fd) * 130; scared = true; }
    }
    let mx, my;
    if (scared && d > 120) { mx = fx; my = fy; }
    else if (d > 260) { // stalk: circle closer in a wide arc
      mx = (dx / d) * w.speed * 0.55 + (-dy / d) * 40;
      my = (dy / d) * w.speed * 0.55 + (dx / d) * 40;
    } else { mx = (dx / d) * w.speed; my = (dy / d) * w.speed; }
    const ml = Math.hypot(mx, my) || 1;
    const inWater = inLake(w.x, w.y);
    w.x += (mx / ml) * w.speed * (inWater ? 0.6 : 1) * dt;
    w.y += (my / ml) * w.speed * (inWater ? 0.6 : 1) * dt;
    w.x = Math.max(50, Math.min(2350, w.x));
    w.y = Math.max(50, Math.min(1750, w.y));
    // Bite when close.
    if (d < p.r + w.r + 6 && w.biteCooldown <= 0) {
      p.health = Math.max(0, p.health - 8);
      p.hurtFlash = 1;
      w.biteCooldown = 1.1;
      game.addMessage('A wolf bites you! (-8 health)');
      game.sfx('hurt');
    }
  }
  // Wolves burn away at dawn.
  if (!game.isNight) game.wolves.length = 0;
}

export function damageWolf(game, wolf, dmg, kx, ky) {
  wolf.hp -= dmg;
  wolf.flash = 1;
  wolf.x += kx * 26; wolf.y += ky * 26;
  game.burst(wolf.x, wolf.y, '#ff5a3c', 8);
  if (wolf.hp <= 0) {
    game.wolves.splice(game.wolves.indexOf(wolf), 1);
    game.inv.fiber += 3;
    game.addMessage('Wolf driven off! +3 fiber (hide)');
    game.sfx('kill');
  }
}

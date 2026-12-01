// shots.js — deterministic staging for the entry's screenshots.
// One job: read ?shot= and set the game to a photogenic, complete-looking state.
// The maker runs the game with ?shot=<name>&seed=7 and captures the canvas.
// This file is loaded by main.js only when a shot is requested; it never
// changes how the game plays for a real player.

export function applyShot(game) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const p = game.player;
  // Freeze the weather for the shot: the live game would re-roll rain
  // during the capture wait and change the frame.
  game.rainT = 9999;
  if (shot === 'start') {
    game.screen = 'title';
    return true;
  }
  game.screen = 'play';
  if (shot === 'day') {
    game.day = 1; game.time = 0.28; game.isNight = false; game.raining = false;
    game.inv = { wood: 8, stone: 5, berry: 6, fiber: 3 };
    p.x = 700; p.y = 620; p.dirX = 1; p.dirY = 0.2;
    p.health = 92; p.hunger = 78; p.warmth = 88;
    game.messages = [{ text: '+3 wood — chop the pines', age: 0.4 }];
    game.cam.x = Math.max(0, Math.min(2400 - 1280, p.x - 640));
    game.cam.y = Math.max(0, Math.min(1800 - 720, p.y - 360));
    return true;
  }
  if (shot === 'night') {
    game.day = 2; game.time = 0.78; game.isNight = true; game.raining = false;
    game.inv = { wood: 6, stone: 4, berry: 3, fiber: 5 };
    p.x = 800; p.y = 700; p.dirX = 0; p.dirY = -1;
    p.health = 74; p.hunger = 55; p.warmth = 62; p.hasTorch = true; p.hasSpear = true;
    game.fires.push({ x: p.x + 60, y: p.y + 40, kind: 'camp', lit: true, t: 0 });
    game.wolves.push(
      { x: p.x + 260, y: p.y - 90, r: 15, hp: 30, maxHp: 34, speed: 120, biteCooldown: 0, flash: 0, state: 'stalk', wanderT: 0, wx: 0, wy: 0 },
      { x: p.x - 240, y: p.y + 130, r: 15, hp: 22, maxHp: 34, speed: 120, biteCooldown: 0, flash: 0, state: 'stalk', wanderT: 0, wx: 0, wy: 0 },
      { x: p.x + 120, y: p.y + 240, r: 15, hp: 34, maxHp: 34, speed: 120, biteCooldown: 0, flash: 0, state: 'stalk', wanderT: 0, wx: 0, wy: 0 },
    );
    game.messages = [
      { text: 'Night falls — ember wolves stir in the dark...', age: 0.4 },
      { text: 'Campfire built! Warmth returns near it.', age: 1.2 },
    ];
    game.cam.x = Math.max(0, Math.min(2400 - 1280, p.x - 640));
    game.cam.y = Math.max(0, Math.min(1800 - 720, p.y - 360));
    return true;
  }
  if (shot === 'craft') {
    game.day = 2; game.time = 0.35; game.isNight = false; game.raining = false;
    game.inv = { wood: 11, stone: 7, berry: 5, fiber: 6 };
    p.x = 640; p.y = 640; p.dirX = 1; p.dirY = 0;
    p.health = 96; p.hunger = 84; p.warmth = 94; p.hasSpear = true;
    game.fires.push({ x: p.x + 90, y: p.y - 60, kind: 'camp', lit: true, t: 0 });
    game.craftOpen = true;
    game.messages = [{ text: 'Spear crafted! Reach + damage up.', age: 0.4 }];
    game.cam.x = Math.max(0, Math.min(2400 - 1280, p.x - 640));
    game.cam.y = Math.max(0, Math.min(1800 - 720, p.y - 360));
    return true;
  }
  return false;
}

// crafting.js — inventory and recipes for Emberfall Isle.
// One job: know what the player carries and what it can become.

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', desc: 'Warmth + light. Wolves keep away.', cost: { wood: 4, stone: 3 }, key: '1' },
  { id: 'torch', name: 'Torch', desc: 'Carried light. Slows the cold.', cost: { wood: 2, fiber: 2 }, key: '2' },
  { id: 'spear', name: 'Spear', desc: 'Longer reach, 15 damage.', cost: { wood: 3, stone: 2 }, key: '3' },
  { id: 'bandage', name: 'Bandage', desc: 'Heals 30 health at once.', cost: { fiber: 2, berry: 1 }, key: '4' },
  { id: 'pyre', name: 'Signal Pyre', desc: 'Light it and be rescued. WINS the game.', cost: { wood: 10, stone: 6, fiber: 4 }, key: '5' },
];

export function makeInventory() {
  return { wood: 0, stone: 0, berry: 0, fiber: 0 };
}

export function canCraft(inv, recipe) {
  return Object.entries(recipe.cost).every(([k, v]) => (inv[k] ?? 0) >= v);
}

export function craft(game, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!canCraft(game.inv, recipe)) {
    game.addMessage(`Need more for ${recipe.name}`);
    game.sfx('deny');
    return false;
  }
  for (const [k, v] of Object.entries(recipe.cost)) game.inv[k] -= v;
  const p = game.player;
  if (recipe.id === 'campfire') {
    game.fires.push({ x: p.x + p.dirX * 46, y: p.y + p.dirY * 46, kind: 'camp', lit: true, t: 0 });
    game.addMessage('Campfire built! Warmth returns near it.');
  } else if (recipe.id === 'torch') {
    p.hasTorch = true;
    game.addMessage('Torch lit! The dark feels smaller.');
  } else if (recipe.id === 'spear') {
    p.hasSpear = true;
    game.addMessage('Spear crafted! Reach + damage up.');
  } else if (recipe.id === 'bandage') {
    p.health = Math.min(100, p.health + 30);
    game.addMessage('Bandage used. +30 health.');
  } else if (recipe.id === 'pyre') {
    game.fires.push({ x: p.x + p.dirX * 46, y: p.y + p.dirY * 46, kind: 'pyre', lit: true, t: 0 });
    game.winT = 0.01;
    game.addMessage('Signal Pyre lit! A ship turns toward the isle...');
  }
  game.sfx('craft');
  game.burst(p.x, p.y, '#ffd76a', 14);
  return true;
}

export const ITEM_LABEL = { wood: 'Wood', stone: 'Stone', berry: 'Berries', fiber: 'Fiber' };
export const ITEM_COLOR = { wood: '#b07a3e', stone: '#9aa3ad', berry: '#e14b6a', fiber: '#7fc76a' };

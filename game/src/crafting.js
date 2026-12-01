// Emberfall Isle — inventory and crafting. Gathering fills the pouch;
// crafting spends it to answer the night: light, reach, and healing.
import { PLAYER } from './config.js';

export const RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, blurb: 'Light + safety: wisps burn near it' },
  { key: '2', id: 'torch', name: 'Torch', cost: { wood: 2 }, blurb: 'Carry light with you at night' },
  { key: '3', id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, blurb: 'Long reach, heavy hits' },
  { key: '4', id: 'bandage', name: 'Bandage', cost: { berry: 2 }, blurb: 'Heal 40 health at once' },
];

export class Inventory {
  constructor() {
    this.wood = 0;
    this.stone = 0;
    this.berry = 0;
    this.torch = 0;
    this.spear = 0;
  }

  add(kind, amount) {
    this[kind] = (this[kind] || 0) + amount;
  }

  canAfford(cost) {
    for (const key of Object.keys(cost)) {
      if ((this[key] || 0) < cost[key]) return false;
    }
    return true;
  }

  spend(cost) {
    for (const key of Object.keys(cost)) this[key] -= cost[key];
  }

  /** Craft by recipe id. Returns the recipe, or null when unaffordable. */
  craft(id, player, world) {
    const recipe = RECIPES.find((r) => r.id === id);
    if (!recipe || !this.canAfford(recipe.cost)) return null;
    this.spend(recipe.cost);
    if (id === 'campfire') {
      world.addCampfire(player.x + Math.cos(player.facing) * 46, player.y + Math.sin(player.facing) * 46);
    } else if (id === 'torch') {
      this.torch = 1;
    } else if (id === 'spear') {
      this.spear = 1;
    } else if (id === 'bandage') {
      player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.bandageHeal);
    }
    return recipe;
  }
}

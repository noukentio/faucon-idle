// calculations.js — Calculs : durées, prix, XP, coûts, limites.
// Que des nombres, aucun affichage et aucune modification d'état
// (sauf updateLimits, qui recalcule invLimit / maxQueue).
// Dépend de : config.js, data.js (zones), state.js.
function getCurrentZone() { return zones[currentZone]; }

// Proie de la zone actuelle : c'est elle qui est chassée, cuisinée et vendue ici.
function getPrey() { return getCurrentZone().prey; }

// Toutes les proies cuites de l'inventaire, quel que soit leur type : la vente,
// le repas et l'artisanat acceptent n'importe quelle proie cuite.
function totalCooked() {
  return zones.reduce((sum, z) => sum + (inventory[z.prey.cooked] || 0), 0);
}

function canUnlockZone(id) {
  if (id <= currentZone) return false;
  const z = zones[id];
  if (!z.unlock) return true;
  if (z.unlock.hunting && skills.hunting.level < z.unlock.hunting) return false;
  if (z.unlock.cooking && skills.cooking.level < z.unlock.cooking) return false;
  if (z.unlock.crafting && skills.crafting.level < z.unlock.crafting) return false;
  if (z.unlock.instincts && instincts.totalPoints < z.unlock.instincts) return false;
  return true;
}

function updateLimits() {
  invLimit = BASE_INV_LIMIT + bagLevel * INV_PER_BAG;
  maxQueue = BASE_MAX_QUEUE + notebookLevel * QUEUE_PER_NOTEBOOK;
}

// Coûts croissants
function getBagCost() {
  // Niveau 1: 40or +3f +2c → puis ×1.8 à chaque niveau
  const mult = Math.pow(1.85, bagLevel);
  return {
    gold: Math.floor(40 * mult),
    prey: Math.floor(3 * mult),
    coal: Math.floor(2 * mult)
  };
}

function getNotebookCost() {
  const mult = Math.pow(1.9, notebookLevel);
  return {
    gold: Math.floor(55 * mult),
    prey: Math.floor(2 * mult),
    coal: Math.floor(4 * mult)
  };
}

// ========== 4. CALCULS (que des nombres, aucun affichage) ==========
function getHuntDuration() {
  const z = getCurrentZone();
  let base = Math.max(1.4, 5 - (skills.hunting.level-1)*0.32) - toolLevel*0.18;
  base *= (1 - instincts.huntSpeed/100) * z.difficulty;
  if (seconds < huntBoostUntil) base *= 0.62;
  return Math.max(0.8, base);
}

function getCookDuration() {
  const z = getCurrentZone();
  let base = Math.max(1.1, 3.5 - (skills.cooking.level-1)*0.22) - toolLevel*0.07;
  return Math.max(0.9, base * z.difficulty * 0.9);
}

function getHuntYield() {
  if (skills.hunting.level >= 8) return Math.random() < 0.45 ? 2 : 1;
  if (skills.hunting.level >= 5) return Math.random() < 0.25 ? 2 : 1;
  if (skills.hunting.level >= 3) return Math.random() < 0.15 ? 2 : 1;
  return 1;
}

function getSellPrice() {
  const z = getCurrentZone();
  let base = 10 + Math.floor(skills.cooking.level*1.8) + toolLevel*1.4;
  base = Math.floor(base * (1 + instincts.goldGain/100) * (1 + (z.difficulty-1)*0.55));
  if (seconds < goldBoostUntil) base = Math.floor(base * 1.2);
  if (passives.merchant) base = Math.floor(base * 1.18);
  return base;
}

function getEatHeal() { return Math.min(10, 6 + skills.cooking.level + toolLevel); }  // v37 (lot validé) : le soin ne grandit plus sans plafond
function getCraftBonus() { return 1 + (skills.crafting.level-1)*0.09; }
function getXpMultiplier() {
  let m = (1 + instincts.xpGain/100) * (1 + (getCurrentZone().difficulty-1)*0.3);
  if (seconds < xpBoostUntil) m *= 1.5;
  return m;
}

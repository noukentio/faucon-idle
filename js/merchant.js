// merchant.js — Marchand roguelite : tirage du stock par run,
// rafraîchissement (20 or) et achats. La réserve d'objets
// possibles (MERCHANT_POOL) est dans data.js.
// Dépend de : data.js, state.js, calculations.js, save.js, game.js (render).
// ========== 6. MARCHAND ==========
// Marchand roguelite : à chaque run, 4 objets tirés au hasard dans la réserve,
// avec un prix qui varie de ±20 %. Le stock est fixe pour la run, puis
// tiré à nouveau à la réincarnation. Un rafraîchissement coûte 20 or.

function rollMerchantStock() {
  const pool = [...MERCHANT_POOL].sort(() => Math.random() - 0.5).slice(0, 4);
  merchantStock = pool.map(it => ({
    ...it,
    price: Math.max(5, Math.round(it.base * (0.8 + Math.random() * 0.4) / 5) * 5)
  }));
}

function rerollMerchant() {
  if (!alive || gold < 20) return;
  gold -= 20; rollMerchantStock();
  addLog("🛒 Nouveau stock du marchand (20 or)");
  saveGame(); render();
}

function buyMerchant(id) {
  if (!alive) return;
  const item = merchantStock.find(x => x.id === id);
  if (!item || gold < item.price) return;
  if (id === "ration" && hp >= maxHp) return;
  if (id === "elixir" && hp >= maxHp) return;
  gold -= item.price;
  if (id === "bait") { huntBoostUntil = seconds + 60; addLog("🛒 Appât doré acheté (boost 60s)"); }
  if (id === "ration") { hp = Math.min(maxHp, hp + 50); addLog("🛒 Ration du voyageur : +50 PV"); }
  if (id === "blade") { toolLevel++; addLog(`🛒 Lame rare : outil niveau ${toolLevel}`); }
  if (id === "charm") { goldenCharm += 3; addLog("🛒 Charme du chasseur : 3 prochaines chasses doublées"); }
  if (id === "elixir") { hp = maxHp; addLog("🛒 Élixir de vie : PV au maximum"); }
  if (id === "xp") { xpBoostUntil = seconds + 90; addLog("🛒 Potion d'expérience : +50 % XP pendant 90s"); }
  if (id === "lucky") { goldBoostUntil = seconds + 120; addLog("🛒 Pièce porte-bonheur : +20 % prix de vente pendant 120s"); }
  if (id === "heart") { maxHp += 20; hp = Math.min(maxHp, hp + 20); addLog("🛒 Cœur de pierre : +20 PV max pour cette run"); }
  if (id === "coal") { addItem("Charbon", 5); addLog("🛒 Sac de charbon : +5 Charbon"); }
  if (id === "cooked") { addItem(getPrey().cooked, 1); addLog(`🛒 Proie dorée : +1 ${getPrey().cooked}`); }
  merchantStock = merchantStock.filter(x => x.id !== id);
  saveGame(); render();
}

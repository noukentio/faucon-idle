// actions.js — Ce que font les boutons : chasser, cuisiner, vendre,
// manger, acheter du charbon, fabriquer, voyager, automatismes.
// Dépend de : config.js, data.js, state.js, calculations.js, save.js.
function travelToZone(id) {
  if (id === currentZone || (id > currentZone && !canUnlockZone(id))) return;
  currentZone = id;
  if (!visitedZones.includes(id)) visitedZones.push(id);
  meta.bestZone = Math.max(meta.bestZone, id);
  if (id > maxZoneReached) {
    maxZoneReached = id;
    questTier = id;
    quests = createQuests(questTier);  // versions plus dures, à réclamer de nouveau
    addLog(`🗺️ Entrée dans : ${zones[id].name}`);
    addLog(`📜 Palier ${QUEST_TIERS[questTier]} — nouvelles quêtes plus dures !`);
  } else {
    addLog(`🗺️ Entrée dans : ${zones[id].name}`);
  }
  saveGame(); render();
}

// Limite d'inventaire PAR TYPE d'objet (et non au total) : chaque type
// (chaque proie morte ou cuite, le charbon...) peut aller jusqu'à invLimit.
// C'est un choix d'équilibrage, affiché honnêtement dans le panneau inventaire.
function addItem(item, amount = 1) {
  const cur = inventory[item] || 0;
  const space = invLimit - cur;
  if (space <= 0) return 0;
  const added = Math.min(amount, space);
  inventory[item] = cur + added;
  return added;
}

// ========== 5. ACTIONS (boutons : chasser, cuisiner, vendre, fabriquer) ==========
function addLog(msg) {
  if (!alive) return;
  const el = document.getElementById("log");
  const d = document.createElement("div");
  d.className = "log-entry";
  const t = String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
  d.innerHTML = `<time>${t}</time> ${msg}`;
  el.prepend(d);
}

function canStartJob(id) {
  if (id === "cook") {
    if (autoBuyCoal && gold >= COAL_PRICE) return (inventory[getPrey().dead]||0) >= 1;
    return (inventory[getPrey().dead]||0) >= 1 && (inventory["Charbon"]||0) >= 1;
  }
  if (id === "hunt") return (inventory[getPrey().dead]||0) < invLimit;
  return true;
}

function startJob(id, silent = false) {
  if (!alive || queue.length >= maxQueue) return false;
  if (id === "cook") {
    if ((inventory["Charbon"]||0) < 1) {
      if (autoBuyCoal && gold >= COAL_PRICE) {
        gold -= COAL_PRICE; addItem("Charbon",1); stats.coalBought++;
        if (!silent) addLog("🛒 Achat auto charbon");
      } else return false;
    }
    if ((inventory[getPrey().dead]||0) < 1 || (inventory[getPrey().cooked]||0) >= invLimit) return false;
    inventory[getPrey().dead]--; inventory["Charbon"]--;
  }
  if (id === "hunt" && (inventory[getPrey().dead]||0) >= invLimit) return false;

  const dur = id === "hunt" ? getHuntDuration() : getCookDuration();
  queue.push({ jobId: id, progress: 0, total: dur });
  if (!silent) addLog(`→ ${id==="hunt" ? "Chasser un " + getPrey().name.toLowerCase() : "Cuisiner un " + getPrey().name.toLowerCase()} (${dur.toFixed(1)}s)`);
  return true;
}

function toggleAuto(type) {
  if (type === "hunt" && skills.hunting.level >= 6) { autoHunt = !autoHunt; addLog(autoHunt?"Auto-Chasse ON":"Auto-Chasse OFF"); }
  if (type === "cook" && skills.cooking.level >= 6) { autoCook = !autoCook; addLog(autoCook?"Auto-Cuisine ON":"Auto-Cuisine OFF"); }
  if (type === "sell") { autoSell = !autoSell; addLog(autoSell?"Auto-Vente ON":"Auto-Vente OFF"); }
  if (type === "buy") { autoBuyCoal = !autoBuyCoal; addLog(autoBuyCoal?"Auto-Achat ON":"Auto-Achat OFF"); }
  saveGame(); render();
}

function changeThreshold(v) {
  autoSellThreshold = Math.max(1, Math.min(99, parseInt(v)||8));
  saveGame(); render();
}

function gainXP(id, amount) {
  const s = skills[id];
  s.xp += Math.floor(amount * getXpMultiplier());
  while (s.xp >= s.xpToLevel) {
    s.xp -= s.xpToLevel; s.level++;
    s.xpToLevel = Math.floor(s.xpToLevel * XP_CURVE);
    addLog(`🎉 ${s.name} → niveau ${s.level}`);
    if (id==="hunting" && s.level===6) addLog("⚙️ Auto-Chasse débloquée");
    if (id==="cooking" && s.level===6) addLog("⚙️ Auto-Cuisine débloquée");
  }
}

// Proie cuite à vendre / manger : celle de la zone actuelle si on en a,
// sinon n'importe quelle autre proie cuite de l'inventaire.
function preyToUse() {
  if ((inventory[getPrey().cooked]||0) > 0) return getPrey().cooked;
  return zones.map(z => z.prey.cooked).find(name => (inventory[name]||0) > 0);
}

// Dépense n proies cuites, celles de la zone actuelle d'abord.
function spendCooked(n) {
  let remaining = n;
  const order = [getPrey().cooked, ...zones.map(z => z.prey.cooked).filter(name => name !== getPrey().cooked)];
  for (const name of order) {
    const take = Math.min(remaining, inventory[name] || 0);
    inventory[name] -= take; remaining -= take;
    if (remaining <= 0) break;
  }
}

function sellPrey(silent=false) {
  const item = preyToUse();
  if (!alive || !item) return;
  inventory[item]--;
  const price = getSellPrice();
  gold += price; stats.sold++;
  if (!silent) addLog(`💰 +${price} or (${item})`);
}

function eatPrey() {
  const item = preyToUse();
  if (!alive || !item) return;
  inventory[item]--;
  const heal = getEatHeal();
  hp = Math.min(maxHp, hp + heal);
  huntBoostUntil = seconds + 26 + Math.floor(skills.crafting.level*1.4);
  gainXP("crafting", 3);
  addLog(`🍖 +${heal} PV (${item})`);
  saveGame(); render();
}

function buyCoal() {
  if (!alive || gold < COAL_PRICE || (inventory["Charbon"]||0) >= invLimit) return;
  gold -= COAL_PRICE; addItem("Charbon",1); stats.coalBought++;
  addLog("🛒 +1 Charbon"); saveGame(); render();
}

function craft(id) {
  if (!alive) return;
  const bonus = getCraftBonus();

  if (id === "bait") {
    if (totalCooked() < 1) return;
    spendCooked(1);
    const dur = Math.floor((40 + skills.hunting.level) * bonus);
    huntBoostUntil = seconds + dur;
    gainXP("crafting", 14); stats.crafted++; stats.baitsCrafted++;
    addLog(`🎣 Appât (${dur}s)`);
  }
  if (id === "ration") {
    if (totalCooked() < 2 || (inventory["Charbon"]||0) < 1) return;
    spendCooked(2); inventory["Charbon"]--;
    const heal = Math.floor(30 * bonus) + toolLevel;
    const g = Math.floor(8 * bonus);
    hp = Math.min(maxHp, hp + heal); gold += g;
    gainXP("crafting", 20); stats.crafted++;
    addLog(`🍲 +${heal} PV +${g} or`);
  }
  if (id === "knife") {
    if (gold < 25 || (inventory["Charbon"]||0) < 3) return;
    gold -= 25; inventory["Charbon"] -= 3;
    toolLevel++; gainXP("crafting", 32); stats.crafted++;
    addLog(`🔪 Outil niveau ${toolLevel}`);
  }

  // Améliorations permanentes
  if (id === "bag") {
    if (bagLevel >= MAX_BAG) return;
    const cost = getBagCost();
    if (gold < cost.gold || totalCooked() < cost.prey || (inventory["Charbon"]||0) < cost.coal) return;
    gold -= cost.gold;
    spendCooked(cost.prey);
    inventory["Charbon"] -= cost.coal;
    bagLevel++;
    updateLimits();
    gainXP("crafting", 35); stats.crafted++;
    addLog(`🎒 Sacoche permanente ! Inventaire max : ${invLimit} (niveau ${bagLevel}/${MAX_BAG})`);
  }
  if (id === "notebook") {
    if (notebookLevel >= MAX_NOTEBOOK) return;
    const cost = getNotebookCost();
    if (gold < cost.gold || totalCooked() < cost.prey || (inventory["Charbon"]||0) < cost.coal) return;
    gold -= cost.gold;
    spendCooked(cost.prey);
    inventory["Charbon"] -= cost.coal;
    notebookLevel++;
    updateLimits();
    gainXP("crafting", 38); stats.crafted++;
    addLog(`📓 Carnet permanent ! File max : ${maxQueue} (niveau ${notebookLevel}/${MAX_NOTEBOOK})`);
  }
  saveGame(); render();
}

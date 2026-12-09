// lifecycle.js — Cycle de vie d'une run : réclamer une quête, vérifier
// les déblocages (passifs, objectif long terme), mourir, se réincarner,
// finir la run plus tôt.
// Dépend de : data.js, state.js, save.js, calculations.js, game.js (render).
function checkLongTerm() {
  if (meta.legend) return;
  if (getLongTermMilestones().every(m => m.progress >= m.target)) {
    meta.legend = true;
    addLog("🏆 LÉGENDE DU FAUCON ! Objectif à long terme accompli — +50 or au départ de chaque run.");
    saveGame();
  }
}

function checkPassives() {
  let unlocked = false;
  for (const def of PASSIVE_DEFS) {
    if (!passives[def.key] && def.condition()) {
      passives[def.key] = true; unlocked = true;
      addLog(`🛡️ Passif débloqué : ${def.name} — ${def.effect}`);
    }
  }
  if (unlocked) saveGame();
}

function claimQuest(id) {
  const q = quests.find(x => x.id === id);
  if (!q || q.claimed || q.progress() < q.target) return;
  q.claimed = true;
  if (questTier === 4) { meta.tier5Claimed++; checkLongTerm(); }
  if (q.reward.gold) gold += q.reward.gold;
  if (q.reward.coal) addItem("Charbon", q.reward.coal);
  addLog(`🏆 Quête terminée : ${q.name}`);
  saveGame(); render();
}

// ========== 7. CYCLE DE VIE D'UNE RUN (fin, mort, réincarnation) ==========
function endRun() {
  if (!alive) return;
  if (!confirm("Terminer la run maintenant ? Tu récupéreras tes instincts gagnés jusqu'ici et tu pourras te réincarner.")) return;
  die();
}

function die() {
  alive = false; queue = []; autoHunt = false; autoCook = false; autoSell = false; autoBuyCoal = false;
  meta.runs++;
  meta.totalHunted += stats.hunted;
  const gained = {
    huntSpeed: Math.floor(stats.hunted/5) + currentZone,
    goldGain: Math.floor(stats.sold/3) + currentZone,
    maxHpBonus: Math.floor(seconds/50) + currentZone,  // v36 : mourir plus loin rapporte plus de PV max
    xpGain: Math.floor((skills.hunting.level + skills.cooking.level + skills.crafting.level)/2),
    startCoal: Math.floor(stats.crafted/2)
  };
  instincts.huntSpeed += gained.huntSpeed;
  instincts.goldGain += gained.goldGain;
  instincts.maxHpBonus += gained.maxHpBonus;
  instincts.xpGain += gained.xpGain;
  instincts.startCoal += gained.startCoal;
  instincts.totalPoints += Object.values(gained).reduce((a,b)=>a+b,0);

  document.getElementById("survivalTime").textContent = String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
  document.getElementById("deathStats").innerHTML = `
    <p>Zone : <strong>${getCurrentZone().name}</strong></p>
    <p>Chassés : ${stats.hunted} | Cuisinés : ${stats.cooked} | Vendus : ${stats.sold}</p>
    <p>PV min : ${minHpReached}</p>
    <p>Sacoches permanentes : ${bagLevel} | Carnets : ${notebookLevel}</p>`;
  document.getElementById("newInstincts").innerHTML = `
    <p>+${gained.huntSpeed}% Vitesse chasse</p>
    <p>+${gained.goldGain}% Or</p>
    <p>+${gained.maxHpBonus} PV max</p>
    <p>+${gained.xpGain}% XP</p>
    <p>+${gained.startCoal} Charbon départ</p>`;
  document.getElementById("deathScreen").style.display = "block";
  saveGame();
}

function reincarnate() {
  // Les bagLevel et notebookLevel sont CONSERVÉS (permanents)
  skills = {
    hunting: { name: "Chasse", level: 1, xp: 0, xpToLevel: BASE_XP_TO_LEVEL },
    cooking: { name: "Cuisine", level: 1, xp: 0, xpToLevel: BASE_XP_TO_LEVEL },
    crafting: { name: "Artisanat", level: 1, xp: 0, xpToLevel: BASE_XP_TO_LEVEL }
  };
  updateLimits();
  let startCoal = Math.min(invLimit, START_COAL + instincts.startCoal);
  let startGold = START_GOLD + (meta.legend ? 50 : 0);
  if (passives.betterStart) { startCoal = Math.min(invLimit, startCoal+2); startGold += 12; }
  inventory = { "Faucon mort": 0, "Faucon cuit": 0, "Charbon": startCoal };
  gold = startGold;
  maxHp = 100 + instincts.maxHpBonus + (passives.survivor ? 22 : 0);
  hp = maxHp; minHpReached = maxHp;
  seconds = 0; queue = []; huntBoostUntil = 0; toolLevel = 0; huntCountForDamage = 0; goldenCharm = 0; xpBoostUntil = 0; goldBoostUntil = 0; rollMerchantStock();
  autoHunt = false; autoCook = false; autoSell = false; autoBuyCoal = false; currentZone = 0; questTier = 0; maxZoneReached = 0; visitedZones = [0];
  stats = { hunted:0, cooked:0, sold:0, crafted:0, baitsCrafted:0, coalBought:0, maxGoldNoCoal:0, secondsInZone4:0, secondsAbove40:0 };
  quests = createQuests();
  alive = true;
  document.getElementById("deathScreen").style.display = "none";
  document.getElementById("log").innerHTML = "";
  addLog(`🧬 Réincarnation – Sacoches (${bagLevel}) et Carnets (${notebookLevel}) conservés`);
  saveGame(); render();
}

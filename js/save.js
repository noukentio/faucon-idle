// save.js — Sauvegarde localStorage + export / import.
// RÈGLES (ne pas casser les parties existantes) : ne jamais renommer
// SAVE_KEY ; à chaque nouvelle donnée, ajouter `?? <défaut>` dans
// applySave() et l'ajouter à getSaveData(), puis incrémenter `version`.
// Dépend de : config.js (SAVE_KEY), state.js, merchant.js (rollMerchantStock).
// ========== 3. SAUVEGARDE ==========
function getSaveData() {
  return {
    skills, inventory, gold, hp, maxHp, seconds, toolLevel, alive,
    huntCountForDamage, huntBoostUntil, minHpReached, stats, instincts, passives,
    autoHunt, autoCook, autoSell, autoSellThreshold, autoBuyCoal, currentZone, questTier, maxZoneReached, visitedZones, meta, goldenCharm, xpBoostUntil, goldBoostUntil, merchantStock,
    bagLevel, notebookLevel,
    quests: quests.map(q => ({ id: q.id, claimed: q.claimed })),
    version: 37, savedAt: Date.now()
  };
}

function saveGame() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(getSaveData()));
  document.getElementById("saveInfo").textContent = "Sauvegardé " + new Date().toLocaleTimeString("fr-FR");
}

function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  try { applySave(JSON.parse(raw)); return true; } catch { return false; }
}

function applySave(data) {
  skills = data.skills || skills;
  inventory = data.inventory || inventory;
  gold = data.gold ?? 20;
  hp = data.hp ?? 100;
  maxHp = data.maxHp ?? 100;
  seconds = data.seconds ?? 0;
  toolLevel = data.toolLevel ?? 0;
  alive = data.alive ?? true;
  huntCountForDamage = data.huntCountForDamage ?? 0;
  huntBoostUntil = data.huntBoostUntil ?? 0;
  minHpReached = data.minHpReached ?? START_HP;
  stats = data.stats || stats;
  stats.maxGoldNoCoal = stats.maxGoldNoCoal ?? 0;
  stats.secondsInZone4 = stats.secondsInZone4 ?? 0;
  stats.secondsAbove40 = stats.secondsAbove40 ?? 0;
  instincts = data.instincts || instincts;
  passives = data.passives || passives;
  meta = { runs: 0, totalHunted: 0, bestZone: 0, tier5Claimed: 0, legend: false, ...(data.meta || {}) };
  autoHunt = data.autoHunt || false;
  autoCook = data.autoCook || false;
  autoSell = data.autoSell || false;
  autoSellThreshold = data.autoSellThreshold ?? 8;
  autoBuyCoal = data.autoBuyCoal ?? false;
  goldenCharm = data.goldenCharm ?? 0;
  xpBoostUntil = data.xpBoostUntil ?? 0;
  goldBoostUntil = data.goldBoostUntil ?? 0;
  merchantStock = (data.merchantStock && data.merchantStock.length) ? data.merchantStock : [];
  if (!merchantStock.length) rollMerchantStock();
  currentZone = data.currentZone ?? 0;
  // Ancienne sauvegarde sans palier : on repart du palier 0 pour ne pas
  // marquer comme réclamées des versions dures jamais faites.
  questTier = data.questTier ?? 0;
  maxZoneReached = data.maxZoneReached ?? currentZone;
  // Ancienne sauvegarde sans historique des visites : on suppose que toutes
  // les zones jusqu'à la plus lointaine atteinte ont été visitées.
  visitedZones = data.visitedZones ?? Array.from({ length: maxZoneReached + 1 }, (_, i) => i);
  quests = createQuests(questTier);
  bagLevel = data.bagLevel ?? 0;
  notebookLevel = data.notebookLevel ?? 0;
  updateLimits();
  for (const k in inventory) if (inventory[k] > invLimit) inventory[k] = invLimit;
  if (data.quests) data.quests.forEach(sq => {
    const q = quests.find(x => x.id === sq.id);
    if (q) q.claimed = sq.claimed;
  });
  queue = [];
}

function resetSave() {
  if (confirm("Tout effacer (y compris les améliorations permanentes) ?")) {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  }
}

function openExport() {
  const text = btoa(unescape(encodeURIComponent(JSON.stringify(getSaveData()))));
  document.getElementById("modalTitle").textContent = "Exporter";
  document.getElementById("saveText").value = text;
  document.getElementById("modalActionBtn").textContent = "Copier";
  document.getElementById("modalActionBtn").onclick = copySave;
  document.getElementById("exportModal").style.display = "flex";
}

function openImport() {
  document.getElementById("modalTitle").textContent = "Importer";
  document.getElementById("saveText").value = "";
  document.getElementById("modalActionBtn").textContent = "Importer";
  document.getElementById("modalActionBtn").onclick = doImport;
  document.getElementById("exportModal").style.display = "flex";
}

function closeModal() { document.getElementById("exportModal").style.display = "none"; }

function copySave() {
  document.getElementById("saveText").select();
  document.execCommand("copy");
  addLog("Sauvegarde copiée !");
  closeModal();
}

function doImport() {
  try {
    applySave(JSON.parse(decodeURIComponent(escape(atob(document.getElementById("saveText").value.trim())))));
    saveGame(); addLog("Import réussi !"); closeModal(); render();
    document.getElementById("deathScreen").style.display = alive ? "none" : "block";
  } catch { alert("Sauvegarde invalide"); }
}

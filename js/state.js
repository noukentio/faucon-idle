// state.js — Tout l'état mutable du jeu.
// État d'une run (remis à zéro par reincarnate() dans lifecycle.js) d'abord,
// puis état permanent (conservé d'une run à l'autre, sauf resetSave).
// Dépend de : config.js, data.js (createQuests).
// ========== 1. ÉTAT ==========
// État d'une run (remis à zéro par reincarnate) :
let invLimit = BASE_INV_LIMIT;
let maxQueue = BASE_MAX_QUEUE;
// État permanent (conservé d'une run à l'autre, sauf resetSave) :
let bagLevel = 0;
let notebookLevel = 0;

// Zone actuelle et palier des quêtes (zone la plus lointaine atteinte).
let currentZone = 0;
let questTier = 0;       // palier des quêtes = zone la plus lointaine atteinte dans la run
let maxZoneReached = 0;
let visitedZones = [0];  // zones déjà visitées dans cette run (la progression est à sens unique)

let skills = {
  hunting:  { name: "Chasse", level: 1, xp: 0, xpToLevel: BASE_XP_TO_LEVEL },
  cooking:  { name: "Cuisine", level: 1, xp: 0, xpToLevel: BASE_XP_TO_LEVEL },
  crafting: { name: "Artisanat", level: 1, xp: 0, xpToLevel: BASE_XP_TO_LEVEL }
};

let inventory = { "Faucon mort": 0, "Faucon cuit": 0, "Charbon": START_COAL };
let gold = START_GOLD, hp = START_HP, maxHp = START_HP, seconds = 0, queue = [];
let huntBoostUntil = 0, toolLevel = 0, alive = true, huntCountForDamage = 0;
let minHpReached = START_HP;

let autoHunt = false, autoCook = false, autoSell = false, autoBuyCoal = false;
let goldenCharm = 0;  // prochaines chasses doublées, achetées au marchand
let xpBoostUntil = 0, goldBoostUntil = 0;
let autoSellThreshold = 8;

let stats = { hunted: 0, cooked: 0, sold: 0, crafted: 0, baitsCrafted: 0, coalBought: 0, maxGoldNoCoal: 0, secondsInZone4: 0, secondsAbove40: 0 };
let instincts = { huntSpeed: 0, goldGain: 0, maxHpBonus: 0, xpGain: 0, startCoal: 0, totalPoints: 0 };
let passives = { toughSkin: false, betterStart: false, efficientCook: false, merchant: false, survivor: false };

// Progression à long terme, conservée d'une run à l'autre : l'objectif
// final est de devenir la Légende du Faucon en validant les 5 étapes.
let meta = { runs: 0, totalHunted: 0, bestZone: 0, tier5Claimed: 0, legend: false };

// Quêtes de la run en cours (recréées à chaque changement de palier).
let quests = createQuests();

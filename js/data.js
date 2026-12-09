// data.js — Données du jeu : zones, quêtes, passifs, réserve du marchand,
// objectif à long terme. Pour ajouter du contenu, on ajoute une entrée
// ici ; le reste du code (affichage, sauvegarde, déblocage) suit tout seul.
// Ne contient que des données et des fabriques ; aucune logique d'affichage.
// Dépend de : config.js (constantes) — et de l'état (state.js) uniquement
// au moment où les fonctions sont appelées, jamais au chargement.
// ========== 2. ZONES, QUÊTES, PASSIFS, OBJECTIF LONG TERME ==========
// Données du jeu : pour ajouter du contenu, on ajoute une entrée ici,
// le reste du code (affichage, sauvegarde, déblocage) suit tout seul.
// Chaque zone a sa propre proie, de plus en plus dangereuse : le Faucon de
// la Forêt, puis Loup, Serpent, Ours et enfin Dragon dans le Cratère. La
// dangerosité se retrouve dans la difficulté et la perte de PV de la zone :
// une proie plus dangereuse rapporte donc plus d'or à la vente.
const zones = [
  { id: 0, name: "Forêt", desc: "Zone de départ.", difficulty: 1.0, hpLoss: 4, unlock: null, prey: { name: "Faucon", dead: "Faucon mort", cooked: "Faucon cuit" } },
  { id: 1, name: "Collines brumeuses", desc: "Un peu plus dangereuses.", difficulty: 1.25, hpLoss: 4, unlock: { hunting: 4, instincts: 30 }, prey: { name: "Loup", dead: "Loup mort", cooked: "Loup cuit" } },
  { id: 2, name: "Marais toxiques", desc: "L'air est lourd.", difficulty: 1.55, hpLoss: 5, unlock: { hunting: 7, cooking: 5, instincts: 70 }, prey: { name: "Serpent", dead: "Serpent mort", cooked: "Serpent cuit" } },
  { id: 3, name: "Montagnes glaciales", desc: "Froid intense.", difficulty: 1.9, hpLoss: 5, unlock: { hunting: 10, cooking: 8, crafting: 6, instincts: 130 }, prey: { name: "Ours", dead: "Ours mort", cooked: "Ours cuit" } },
  { id: 4, name: "Cratère volcanique", desc: "Zone finale.", difficulty: 2.4, hpLoss: 6, unlock: { hunting: 14, cooking: 12, crafting: 10, instincts: 200 }, prey: { name: "Dragon", dead: "Dragon mort", cooked: "Dragon cuit" } }
];
const QUEST_TIERS = ["I", "II", "III", "IV", "V"];

// Palier de zone : chaque zone plus lointaine recrée des versions plus dures
// des quêtes de production et de survie : objectifs x(1 + palier x 0,5),
// récompenses en or x(1 + palier x 0,4). Palier 0 = x1, palier 4 = x3 / x2,6.

function createQuests(tier = 0) {
  const tgt = base => Math.round(base * (1 + tier * 0.5));
  const rew = base => Math.round(base * (1 + tier * 0.4));
  return [
    { id: "p1", type: "production", tier, name: "Chasseur débutant", desc: `Chasse ${tgt(15)} proies`, target: tgt(15), progress: () => stats.hunted, reward: { gold: rew(35) }, claimed: false },
    { id: "p2", type: "production", tier, name: "Cuisinier productif", desc: `Cuisine ${tgt(12)} proies`, target: tgt(12), progress: () => stats.cooked, reward: { gold: rew(40) }, claimed: false },
    { id: "p3", type: "production", tier, name: "Marchand en herbe", desc: `Vends ${tgt(10)} proies`, target: tgt(10), progress: () => stats.sold, reward: { gold: rew(45) }, claimed: false },
    { id: "p4", type: "production", tier, name: "Artisan appliqué", desc: `Fabrique ${tgt(5)} objets`, target: tgt(5), progress: () => stats.crafted, reward: { gold: rew(40), coal: 2 }, claimed: false },
    { id: "s1", type: "survival", tier, name: "Tenace", desc: `Survis ${Math.round(tgt(300)/60)} minutes`, target: tgt(300), progress: () => seconds, reward: { gold: rew(50) }, claimed: false },
    { id: "s2", type: "survival", tier, name: "Prudent", desc: `Reste ${Math.round(tgt(180)/60)} minutes au-dessus de 40 PV`, target: tgt(180), progress: () => stats.secondsAbove40, reward: { gold: rew(50) }, claimed: false },
    { id: "s3", type: "survival", tier, name: "Ambitieux", desc: `Atteins ${tgt(100)} or en une run`, target: tgt(100), progress: () => gold, reward: { gold: rew(40) }, claimed: false },
    { id: "e0", type: "environment", zone: 0, name: "Esprit de la Forêt", desc: "Fabrique 3 appâts", target: 3, progress: () => stats.baitsCrafted, reward: { gold: 30 }, claimed: false },
    { id: "e1", type: "environment", zone: 1, name: "Brumes des Collines", desc: "Vends 12 proies", target: 12, progress: () => stats.sold, reward: { gold: 50 }, claimed: false },
    { id: "e2", type: "environment", zone: 2, name: "Survivant des Marais", desc: "Cuisine 10 proies sans mourir", target: 10, progress: () => stats.cooked, reward: { gold: 60 }, claimed: false },
    { id: "e3", type: "environment", zone: 3, name: "Rigueur des Montagnes", desc: "Atteins 50 or sans acheter de charbon", target: 50, progress: () => stats.maxGoldNoCoal, reward: { gold: 70 }, claimed: false },
    { id: "e4", type: "environment", zone: 4, name: "Maître du Cratère", desc: "Survis 6 minutes dans le Cratère", target: 360, progress: () => stats.secondsInZone4, reward: { gold: 120 }, claimed: false }
  ];
}

function getLongTermMilestones() {
  const unlocked = PASSIVE_DEFS.filter(d => passives[d.key]).length;
  return [
    { name: "Atteindre le Cratère", desc: "Zone 4, la plus lointaine", progress: meta.bestZone, target: 4 },
    { name: "Maîtriser les passifs", desc: "Les 5 passifs débloqués", progress: unlocked, target: 5 },
    { name: "Cumuler 150 instincts", desc: "En plusieurs runs", progress: instincts.totalPoints, target: 150 },
    { name: "Chasser 500 proies au total", desc: "Toutes runs confondues", progress: meta.totalHunted + stats.hunted, target: 500 },
    { name: "Réclamer 3 quêtes Palier V", desc: "Quêtes du Cratère, palier max", progress: meta.tier5Claimed, target: 3 }
  ];
}

// Passifs permanents : une fois débloqués, ils sont conservés d'une run à
// l'autre. Chaque condition se fait en une seule run.
const PASSIVE_DEFS = [
  { key: "toughSkin",     name: "Peau dure",        effect: "1 chasse sur 2 ne fait pas perdre de PV", condition: () => stats.hunted >= 40,              label: "Chasse 40 proies en une run" },
  { key: "efficientCook", name: "Cuisine efficace", effect: "+6 XP par proie cuisinée",              condition: () => stats.cooked >= 25,              label: "Cuisine 25 proies en une run" },
  { key: "merchant",      name: "Marchand",         effect: "+18 % prix de vente",                   condition: () => stats.sold >= 30,                label: "Vends 30 proies en une run" },
  { key: "betterStart",   name: "Bon départ",       effect: "+2 charbon et +12 or au départ",        condition: () => skills.crafting.level >= 5,      label: "Atteins le niveau 5 en Artisanat" },
  { key: "survivor",      name: "Survivant",        effect: "+22 PV max",                            condition: () => seconds >= 600,                  label: "Survis 10 minutes en une run" }
];

const MERCHANT_POOL = [
  { id: "bait",   name: "Appât doré",         desc: "Boost chasse 60s",                 base: 35 },
  { id: "ration", name: "Ration du voyageur", desc: "+50 PV",                           base: 30 },
  { id: "blade",  name: "Lame rare",          desc: "+1 niveau d'outil, sans charbon",  base: 60 },
  { id: "charm",  name: "Charme du chasseur",   desc: "3 prochaines chasses doublées",    base: 90 },
  { id: "elixir", name: "Élixir de vie",      desc: "PV restaurés au maximum",          base: 45 },
  { id: "xp",     name: "Potion d'expérience", desc: "+50 % XP pendant 90s",           base: 50 },
  { id: "lucky",  name: "Pièce porte-bonheur", desc: "+20 % prix de vente pendant 120s", base: 70 },
  { id: "heart",  name: "Cœur de pierre",     desc: "+20 PV max pour cette run",        base: 100 },
  { id: "coal",   name: "Sac de charbon",     desc: "+5 Charbon",                       base: 25 },
  { id: "cooked", name: "Proie dorée",        desc: "+1 proie cuite de la zone actuelle, prête à vendre ou manger", base: 20 }
];
let merchantStock = [];

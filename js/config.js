// config.js — Constantes de réglage (section 0).
// Tous les nombres d'équilibrage vivent ici. Pour changer la difficulté,
// on modifie ce fichier, pas le code qui les utilise.
// ATTENTION : ne jamais renommer SAVE_KEY — les sauvegardes existantes
// sont stockées sous ce nom dans localStorage (le "v21" est historique).
// ========== 0. CONSTANTES DE RÉGLAGE ==========
// Tous les nombres d'équilibrage vivent ici : pour changer la difficulté,
// on modifie cette section, pas le code qui les utilise.
// ATTENTION : ne jamais renommer SAVE_KEY — les sauvegardes existantes
// sont stockées sous ce nom dans localStorage (le "v21" est historique).
const SAVE_KEY = "idleFalconSave_v21";
const COAL_PRICE = 6;
const MAX_BAG = 5;
const MAX_NOTEBOOK = 4;
const BASE_INV_LIMIT = 20;    // places d'inventaire par type d'objet, sans sacoche
const INV_PER_BAG = 5;        // places gagnées par niveau de sacoche
const BASE_MAX_QUEUE = 10;    // tâches en file d'attente, sans carnet
const QUEUE_PER_NOTEBOOK = 2; // tâches gagnées par niveau de carnet
const BASE_XP_TO_LEVEL = 80;  // XP pour passer du niveau 1 au niveau 2
const XP_CURVE = 1.32;        // multiplicateur d'XP requise à chaque niveau
const HP_LOSS_INTERVAL = 10;  // secondes entre deux pertes de PV passives (v36 : départ difficile)
const AUTOSAVE_INTERVAL = 5;  // secondes entre deux sauvegardes automatiques
const START_GOLD = 20;
const START_COAL = 3;
const START_HP = 100;
const TICK_MS = 1000;         // durée d'un tick de jeu (1 seconde)

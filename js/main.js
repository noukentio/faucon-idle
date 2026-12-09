// main.js — Point d'entrée : chargement de la sauvegarde, premier
// affichage, puis lancement de la boucle de jeu (un tick par seconde).
// Doit être chargé en dernier, après tous les autres fichiers js/.
// Démarrage
if (!merchantStock.length) rollMerchantStock();
updateLimits();
if (loadGame()) addLog("Sauvegarde chargée.");
else addLog("Bienvenue dans Faucon Idle. Chasse, cuisine, vends et survis.");
if (!alive) document.getElementById("deathScreen").style.display = "block";
render();
setInterval(tick, TICK_MS);

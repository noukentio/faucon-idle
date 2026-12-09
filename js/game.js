// game.js — Boucle de jeu (tick, une fois par seconde) et affichage.
// render() redessine tous les panneaux à partir de l'état. Il ne modifie
// jamais l'état du jeu : toute la logique vit dans les autres fichiers.
// Dépend de : tout le reste (état, calculs, actions, marchand, cycle de vie).
// ========== 8. BOUCLE DE JEU (un tick par seconde) ==========
function tick() {
  if (!alive) return;
  seconds++;
  document.getElementById("time").textContent = String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");

  const z = getCurrentZone();
  if (hp >= 40) stats.secondsAbove40++;
  if (currentZone === 4) stats.secondsInZone4++;
  if (stats.coalBought === 0) stats.maxGoldNoCoal = Math.max(stats.maxGoldNoCoal, gold);
  // v37 (lot validé) : le drain passif monte avec la durée de la run
  // (+1 PV toutes les 90 s) — aucune run ne peut durer indéfiniment.
  if (seconds % HP_LOSS_INTERVAL === 0) {
    hp = Math.max(0, hp - z.hpLoss - Math.floor(seconds/90));
    if (hp < minHpReached) minHpReached = hp;
    if (hp <= 0) { die(); return; }
  }

  if (autoSell) while (totalCooked() > autoSellThreshold) sellPrey(true);
  if (autoHunt && queue.length < maxQueue) startJob("hunt", true);
  if (autoCook && queue.length < maxQueue) startJob("cook", true);

  if (queue.length > 0) {
    const a = queue[0];
    a.progress += 1;
    if (a.progress >= a.total) {
      if (a.jobId === "hunt") {
        let qty = getHuntYield();
        if (goldenCharm > 0) { qty += 1; goldenCharm--; }
        const added = addItem(getPrey().dead, qty);
        stats.hunted += added;
        gainXP("hunting", 12 + skills.hunting.level);
        huntCountForDamage++;
        const lose = !(passives.toughSkin && huntCountForDamage % 2 === 1);
        if (lose) {
          hp = Math.max(0, hp - z.hpLoss);
          if (hp < minHpReached) minHpReached = hp;
          addLog(`✓ +${added} ${getPrey().dead} (−${z.hpLoss} PV)`);
        } else addLog(`✓ +${added} ${getPrey().dead} (Peau dure)`);
        if (hp <= 0) { queue.shift(); die(); return; }
      } else {
        if (addItem(getPrey().cooked, 1)) {
          stats.cooked++;
          let xp = 9 + skills.cooking.level;
          if (passives.efficientCook) xp += 6;
          gainXP("cooking", xp);
          addLog(`✓ +1 ${getPrey().cooked}`);
        }
      }
      queue.shift();
    }
  }
  checkPassives();
  checkLongTerm();
  if (seconds % AUTOSAVE_INTERVAL === 0) saveGame();
  render();
}

// ========== 9. AFFICHAGE ==========
// render() redessine tous les panneaux à partir de l'état. Il ne modifie
// jamais l'état du jeu : toute la logique vit dans les sections 4 à 8.
function render() {
  if (!alive) return;
  document.getElementById("currentZoneName").textContent = getCurrentZone().name;
  document.getElementById("invLimitLabel").textContent = `(max ${invLimit} par objet)`;

  document.getElementById("skills").innerHTML = Object.values(skills).map(s => {
    const pct = Math.min(100, (s.xp/s.xpToLevel)*100);
    return `<div class="skill-row"><div style="flex:1"><strong>${s.name}</strong> Nv.${s.level}
      <div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div></div>
      <span>${s.xp}/${s.xpToLevel}</span></div>`;
  }).join("");

  const canH = canStartJob("hunt") && queue.length < maxQueue;
  const canC = canStartJob("cook") && queue.length < maxQueue;
  document.getElementById("jobs").innerHTML = `
    <div class="job-row">
      <div><strong>Chasser un ${getPrey().name.toLowerCase()}</strong><br><span class="bonus">${getHuntDuration().toFixed(1)}s</span>
        ${skills.hunting.level>=6?`<div class="auto-label">Auto débloqué</div>`:`<div class="auto-label">Auto au nv.6</div>`}</div>
      <div style="display:flex;gap:6px">
        <button ${canH?"":"disabled"} onclick="startJob('hunt')">Lancer</button>
        ${skills.hunting.level>=6?`<button class="${autoHunt?"auto-on":"auto-off"}" onclick="toggleAuto('hunt')">${autoHunt?"ON":"OFF"}</button>`:""}
      </div>
    </div>
    <div class="job-row">
      <div><strong>Cuisiner un ${getPrey().name.toLowerCase()}</strong><br><span class="bonus">${getCookDuration().toFixed(1)}s</span>
        ${skills.cooking.level>=6?`<div class="auto-label">Auto débloqué</div>`:`<div class="auto-label">Auto au nv.6</div>`}</div>
      <div style="display:flex;gap:6px">
        <button ${canC?"":"disabled"} onclick="startJob('cook')">Lancer</button>
        ${skills.cooking.level>=6?`<button class="${autoCook?"auto-on":"auto-off"}" onclick="toggleAuto('cook')">${autoCook?"ON":"OFF"}</button>`:""}
      </div>
    </div>`;

  const cooked = totalCooked();
  const coal = inventory["Charbon"]||0;
  // Une ligne par type de proie (morte et cuite) : on montre toujours la proie
  // de la zone actuelle, et les autres dès qu'on en possède.
  const preyRows = zones.map(z => {
    const d = inventory[z.prey.dead]||0, c = inventory[z.prey.cooked]||0;
    if (d === 0 && c === 0 && z.id !== currentZone) return "";
    return `<div class="inv-row"><span>${z.prey.dead}</span><span class="${d>=invLimit?"full":""}">${d}/${invLimit}</span></div>
    <div class="inv-row"><span>${z.prey.cooked}</span><span class="${c>=invLimit?"full":""}">${c}/${invLimit}</span></div>`;
  }).join("");
  // Le panneau inventaire est reconstruit à chaque tick (une fois par seconde) :
  // sans ça, le champ de seuil perdrait le focus et la saisie en cours.
  // On mémorise donc le focus, la valeur tapée et la position du curseur
  // avant la reconstruction, puis on les restaure sur le nouveau champ.
  const thresholdEl = document.getElementById("autoSellThreshold");
  const thresholdFocused = thresholdEl && document.activeElement === thresholdEl;
  const thresholdDraft = thresholdFocused ? thresholdEl.value : null;
  const thresholdSel = thresholdFocused ? [thresholdEl.selectionStart, thresholdEl.selectionEnd] : null;
  document.getElementById("inventory").innerHTML = `
    ${preyRows}
    <div class="action-row">
      <button class="sell" ${cooked<1?"disabled":""} onclick="sellPrey()">Vendre (${getSellPrice()})</button>
      <button class="eat" ${cooked<1?"disabled":""} onclick="eatPrey()">Manger</button>
    </div>
    <div class="auto-row" style="margin-top:8px">
      <div><strong>Vente auto</strong><br><span class="bonus">Seuil </span>
        <input id="autoSellThreshold" type="number" min="1" max="99" value="${thresholdDraft ?? autoSellThreshold}" onchange="changeThreshold(this.value)"></div>
      <button class="${autoSell?"auto-on":"auto-off"}" onclick="toggleAuto('sell')">${autoSell?"ON":"OFF"}</button>
    </div>
    <div class="inv-row"><span>Charbon</span><span class="${coal>=invLimit?"full":""}">${coal}/${invLimit}</span></div>
    <div class="action-row">
      <button class="buy" ${gold<COAL_PRICE||coal>=invLimit?"disabled":""} onclick="buyCoal()">Acheter (${COAL_PRICE})</button>
    </div>
    <div class="auto-row">
      <div><strong>Achat auto charbon</strong></div>
      <button class="${autoBuyCoal?"auto-on":"auto-off"}" onclick="toggleAuto('buy')">${autoBuyCoal?"ON":"OFF"}</button>
    </div>`;
  if (thresholdFocused) {
    const el = document.getElementById("autoSellThreshold");
    el.focus();
    try { if (thresholdSel[0] !== null) el.setSelectionRange(thresholdSel[0], thresholdSel[1]); } catch (e) { /* certains navigateurs refusent la sélection sur un champ number */ }
  }

  document.getElementById("queueCount").textContent = `(${queue.length}/${maxQueue})`;
  const qEl = document.getElementById("queue");
  if (!queue.length) qEl.innerHTML = "<em style='color:#777'>File vide</em>";
  else qEl.innerHTML = queue.map((a,i) => {
    const name = a.jobId==="hunt"?"Chasser":"Cuisiner";
    const pct = Math.min(100, Math.floor((a.progress/a.total)*100));
    const rem = Math.max(0, Math.ceil(a.total-a.progress));
    return `<div class="queue-item ${i===0?"running":""}">
      <div><strong>${i===0?"▶ ":""}${name}</strong>
      ${i===0?`<div style="font-size:0.75rem;color:#a5d6a7">En cours • ${rem}s</div>`:""}</div>
      <span>${pct}%</span></div>
      <div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div>`;
  }).join("");

  // ========== ARTISANAT ==========
  const bagCost = getBagCost();
  const noteCost = getNotebookCost();
  const canBag = bagLevel < MAX_BAG && gold >= bagCost.gold && cooked >= bagCost.prey && coal >= bagCost.coal;
  const canNote = notebookLevel < MAX_NOTEBOOK && gold >= noteCost.gold && cooked >= noteCost.prey && coal >= noteCost.coal;

  document.getElementById("crafting").innerHTML = `
    <div style="margin-bottom:6px;font-size:0.78rem;color:#81c784">Bonus artisanat : +${Math.floor((getCraftBonus()-1)*100)}%</div>

    <div class="craft-row">
      <div><strong>Appât de chasse</strong><br><span class="bonus">1 proie cuite</span></div>
      <button class="craft" ${cooked<1?"disabled":""} onclick="craft('bait')">Fabriquer</button>
    </div>
    <div class="craft-row">
      <div><strong>Ration de survie</strong><br><span class="bonus">2 proies cuites + 1 Charbon</span></div>
      <button class="craft" ${cooked<2||coal<1?"disabled":""} onclick="craft('ration')">Fabriquer</button>
    </div>
    <div class="craft-row">
      <div><strong>Couteau de chasseur</strong><br><span class="bonus">25 or + 3 Charbon</span></div>
      <button class="craft" ${gold<25||coal<3?"disabled":""} onclick="craft('knife')">Fabriquer</button>
    </div>

    <div style="margin:12px 0 6px;font-size:0.82rem;color:#ce93d8">Améliorations permanentes</div>

    <div class="craft-row">
      <div>
        <strong>Sacoche renforcée</strong> <span class="perm">(permanent)</span><br>
        <span class="bonus">${bagCost.gold} or + ${bagCost.prey} proies cuites + ${bagCost.coal} Charbon</span><br>
        <span class="bonus">Niveau ${bagLevel}/${MAX_BAG} → Inventaire ${invLimit}</span>
      </div>
      <button class="craft" ${canBag?"":"disabled"} onclick="craft('bag')">
        ${bagLevel >= MAX_BAG ? "MAX" : "Fabriquer"}
      </button>
    </div>
    <div class="craft-row">
      <div>
        <strong>Carnet d'expédition</strong> <span class="perm">(permanent)</span><br>
        <span class="bonus">${noteCost.gold} or + ${noteCost.prey} proies cuites + ${noteCost.coal} Charbon</span><br>
        <span class="bonus">Niveau ${notebookLevel}/${MAX_NOTEBOOK} → File ${maxQueue}</span>
      </div>
      <button class="craft" ${canNote?"":"disabled"} onclick="craft('notebook')">
        ${notebookLevel >= MAX_NOTEBOOK ? "MAX" : "Fabriquer"}
      </button>
    </div>`;

  // --- Panneau Quêtes : le palier suit la zone la plus lointaine atteinte dans la run
  document.getElementById("questsTitle").textContent = `📜 Quêtes d'expédition — Palier ${QUEST_TIERS[questTier]} (${zones[questTier].name})`;
  const visible = quests.filter(q => q.type !== "environment" || q.zone === currentZone);
  document.getElementById("quests").innerHTML = visible.map(q => {
    const prog = Math.min(q.progress(), q.target);
    const done = prog >= q.target;
    const cat = q.type==="production"?"Production":q.type==="survival"?"Survie":"Environnement";
    const status = q.claimed ? `<span class="quest-done">✓</span>` :
                   done ? `<button class="claim" onclick="claimQuest('${q.id}')">Réclamer</button>` :
                   `<span>${prog}/${q.target}</span>`;
    return `<div class="quest-row"><div><span class="quest-cat">${cat}</span><br><strong>${q.name}</strong><br><span class="bonus">${q.desc} — Récompense : ${q.reward.gold} or${q.reward.coal ? ` + ${q.reward.coal} charbon` : ""}</span></div>${status}</div>`;
  }).join("");

  // --- Panneau Zones
  // Progression à sens unique : une zone quittée ne peut pas être revisitée.
  // Trois états : actuelle (✓), quittée (déjà visitée, plus de retour possible),
  // jamais visitée (bouton Voyager si débloquée, 🔒 + conditions sinon).
  document.getElementById("zones").innerHTML =
    `<div style="margin-bottom:6px;font-size:0.78rem;color:#ffcc80">Sens unique : une zone quittée ne peut pas être revisitée — ses proies restent utilisables, mais ne peuvent plus être chassées.</div>` +
    zones.map(z => {
    const isCur = z.id === currentZone;
    const isPast = visitedZones.includes(z.id) && !isCur;
    const canGo = canUnlockZone(z.id);
    let req = "";
    if (z.unlock) {
      const p = [];
      if (z.unlock.hunting) p.push(`Chasse ${z.unlock.hunting}`);
      if (z.unlock.cooking) p.push(`Cuisine ${z.unlock.cooking}`);
      if (z.unlock.crafting) p.push(`Artisanat ${z.unlock.crafting}`);
      if (z.unlock.instincts) p.push(`${z.unlock.instincts} Instincts`);
      req = p.join(" + ");
    }
    return `<div class="zone-row ${isCur?"current-zone":""}">
      <div><strong>${z.name}</strong> ${isCur?"(actuelle)":isPast?"(quittée)":""}
        <div class="bonus">${z.desc}</div>
        ${!isCur && !isPast && req && !canGo ? `<div style="font-size:0.72rem;color:#ef9a9a">${req}</div>`:""}
        ${isPast ? `<div style="font-size:0.72rem;color:#ef9a9a">Sens unique — proie non chassable ici</div>`:""}
        <div style="font-size:0.72rem;color:#90caf9">x${z.difficulty} • −${z.hpLoss} PV • Proie : ${z.prey.name}</div>
      </div>
      ${isCur?"<span>✓</span>":isPast?"<span class='locked-zone'>Quittée</span>":canGo?`<button class="zone" onclick="travelToZone(${z.id})">Voyager</button>`:"<span class='locked-zone'>🔒</span>"}
    </div>`;
  }).join("");

  // --- Panneau Marchand
  document.getElementById("merchant").innerHTML = `
    <div style="margin-bottom:6px;font-size:0.78rem;color:#81c784">Stock tiré au hasard pour cette run — il change à la réincarnation.</div>
    ${merchantStock.length ? merchantStock.map(it => `
    <div class="craft-row">
      <div><strong>${it.name}</strong><br><span class="bonus">${it.price} or — ${it.desc}</span></div>
      <button class="buy" ${gold<it.price||((it.id==="ration"||it.id==="elixir")&&hp>=maxHp)?"disabled":""} onclick="buyMerchant('${it.id}')">Acheter</button>
    </div>`).join("") : "<em style='color:#777'>Stock épuisé pour cette run.</em>"}
    <div class="craft-row" style="margin-top:8px">
      <div><strong>Rafraîchir le stock</strong><br><span class="bonus">20 or — 4 nouveaux objets au hasard</span></div>
      <button class="buy" ${gold<20?"disabled":""} onclick="rerollMerchant()">Rafraîchir</button>
    </div>`;

  // --- Panneau Passifs
  document.getElementById("passives").innerHTML = PASSIVE_DEFS.map(def => `
    <div class="passive-row"><div><strong>${def.name}</strong><br><span class="bonus">${def.effect}</span><br><span style="font-size:0.72rem;color:#888">${passives[def.key] ? "Débloqué" : "🔒 " + def.label}</span></div><span class="${passives[def.key]?"passive-unlocked":"passive-locked"}">${passives[def.key]?"✓":"🔒"}</span></div>`).join("");

  // --- Panneau Objectif à long terme
  const milestones = getLongTermMilestones();
  const doneCount = milestones.filter(m => m.progress >= m.target).length;
  document.getElementById("longTerm").innerHTML = `
    <div style="margin-bottom:8px;font-size:0.86rem">${meta.legend ? "🏆 <strong>LÉGENDE DU FAUCON</strong> — objectif accompli ! +50 or au départ de chaque run." : `Deviens la Légende du Faucon : ${doneCount}/5 étapes validées — ${meta.runs} run${meta.runs > 1 ? "s" : ""} terminée${meta.runs > 1 ? "s" : ""}.`}</div>
    ${milestones.map(m => {
      const prog = Math.min(m.progress, m.target);
      const done = prog >= m.target;
      return `<div style="padding:6px 0;border-bottom:1px solid #333">
        <div style="display:flex;justify-content:space-between;font-size:0.86rem;gap:8px"><span>${done ? "✅" : "⬜"} <strong>${m.name}</strong> <span class="bonus">${m.desc}</span></span><span>${prog}/${m.target}</span></div>
        <div class="bar"><div class="bar-fill" style="width:${Math.round(prog / m.target * 100)}%"></div></div>
      </div>`;
    }).join("")}`;

  document.getElementById("gold").textContent = gold;
  document.getElementById("hp").textContent = hp;
  document.getElementById("maxHp").textContent = maxHp;
  document.getElementById("toolLevel").textContent = toolLevel;
  document.getElementById("instinctPoints").textContent = instincts.totalPoints;
  document.getElementById("huntBonus").textContent = seconds < huntBoostUntil ? "x1.6" : "x1.0";
}

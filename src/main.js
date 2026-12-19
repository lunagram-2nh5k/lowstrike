import './styles.css';
import { WEAPONS } from './game/constants.js';
import { LowStrikeEngine } from './game/engine.js';
import { TouchControls } from './game/touchControls.js';
import { HudLayoutManager } from './game/hudLayout.js';

// Saved user preferences
const PREFS_KEY = 'lowstrike_prefs';
const defaultPrefs = {
  team: 'ct',
  enemyDiff: 'normal',
  allyDiff: 'normal',
  sens: 1.1,
  fov: 76,
  scale: 1.0,
  autoFire: false,
  sound: true
  ,crosshairDynamic: true, crosshairLength: 8, crosshairWidth: 2, crosshairGap: 1, crosshairDot: 3
};

function loadPrefs() {
  try {
    return { ...defaultPrefs, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return { ...defaultPrefs };
  }
}

function savePrefs(p) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {}
}

const prefs = loadPrefs();
prefs.rankedMode ||= 'competitive';
prefs.rankedMap ||= 'dust';
const RATING_KEY = 'lowstrike_ranked_mmr';
let rating = Number(localStorage.getItem(RATING_KEY)) || 100;
const rankedMaps = { competitive: [['dust','De Dust'],['mirage','De Mirage']], duo: [['dust-mini','De Dust Mini'],['mirage-mini','De Mirage Mini']], duel: [['duel-yard','Арена · двор'],['duel-hangar','Арена · ангар']] };
function rankTitle(mmr) {
  if (mmr >= 2000) return 'ЛЕГЕНДА'; if (mmr >= 1900) return 'ЭЛИТА'; if (mmr >= 1800) return 'МАСТЕР';
  if (mmr >= 1700) return 'ЧЕМПИОН'; if (mmr >= 1600) return 'РЕЙНДЖЕР'; if (mmr >= 1500) return 'ФЕНИКС';
  if (mmr >= 1000) return `ГОЛД ${Math.min(4,Math.floor((mmr-1000)/100)+1)}`;
  if (mmr >= 500) return `СИЛЬВЕР ${Math.min(4,Math.floor((mmr-500)/100)+1)}`;
  return `БРОНЗА ${Math.max(1,Math.min(4,Math.floor((mmr-100)/100)+1))}`;
}
function updateRank() { document.getElementById('rank-name').textContent=rankTitle(rating); document.getElementById('rank-mmr').textContent=rating; }
updateRank();
document.querySelectorAll('.rank-mode').forEach(btn=>btn.classList.toggle('active',btn.dataset.mode===prefs.rankedMode));

// DOM references
const canvas = document.getElementById('game-canvas');
const mainMenu = document.getElementById('main-menu');
const hud = document.getElementById('hud');
const scopeOverlay = document.getElementById('scope-overlay');
const damageVignette = document.getElementById('damage-vignette');
const flashOverlay = document.getElementById('flash-overlay');
const damageArc = document.getElementById('damage-arc');
const hitmarker = document.getElementById('hitmarker');
const hudBanner = document.getElementById('hud-banner');
const hudBannerTitle = document.getElementById('hud-banner-title');
const hudBannerSub = document.getElementById('hud-banner-sub');
const killFeed = document.getElementById('kill-feed');
const bombProgress = document.getElementById('bomb-progress');
const bpFill = document.getElementById('bp-fill');
const bpLabel = document.getElementById('bp-label');
const spectateBar = document.getElementById('spectate-bar');
const spectateName = document.getElementById('spectate-name');
const btnBomb = document.getElementById('btn-bomb');
const btnBombIcon = document.getElementById('btn-bomb-icon');
const btnBombText = document.getElementById('btn-bomb-text');
const btnPickup = document.getElementById('btn-pickup');

let bannerTimeout = null;
let hitTimeout = null;

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function showModal(id) {
  document.getElementById(id)?.classList.remove('hidden');
}

function hideModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

function showBanner(title, sub = '', duration = 2.0) {
  hudBannerTitle.textContent = title;
  hudBannerSub.textContent = sub;
  hudBanner.classList.remove('hidden');
  clearTimeout(bannerTimeout);
  bannerTimeout = setTimeout(() => hudBanner.classList.add('hidden'), duration * 1000);
}

// Create engine
const engine = new LowStrikeEngine(canvas, {
  onBanner: showBanner,
  onScope: (active) => scopeOverlay.classList.toggle('hidden', !active),
  onHitmarker: (isHead) => {
    hitmarker.classList.toggle('head', !!isHead);
    hitmarker.classList.add('show');
    clearTimeout(hitTimeout);
    hitTimeout = setTimeout(() => hitmarker.classList.remove('show'), 140);
  },
  onKillFeed: (entry) => {
    const row = document.createElement('div');
    row.className = 'kf-row';
    const kCls = entry.killerTeam === 'ct' ? 'kf-ct' : 'kf-t';
    const vCls = entry.victimTeam === 'ct' ? 'kf-ct' : 'kf-t';
    row.innerHTML = `<span class="${kCls}">${entry.killer}</span><span class="kf-wpn">[${entry.weapon}]</span>${
      entry.headshot ? '<span class="kf-hs">✦</span>' : ''
    }<span class="${vCls}">${entry.victim}</span>`;
    killFeed.prepend(row);
    while (killFeed.children.length > 4) killFeed.removeChild(killFeed.lastChild);
    setTimeout(() => row.remove(), 5200);
  },
  onKillFeedClear: () => {
    killFeed.innerHTML = '';
  },
  onWeaponChange: (slot, wId, slots) => {
    document.getElementById('wslot-primary').textContent = slots.primary ? WEAPONS[slots.primary].name : '—';
    document.getElementById('wslot-pistol').textContent = slots.pistol ? WEAPONS[slots.pistol].name : '—';
    document.querySelectorAll('.wslot').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.slot === slot);
    });
    document.querySelector('.wslot-bomb')?.classList.toggle('hidden', !slots.bomb);
  },
  onBuyPhaseEnd: () => {
    hideModal('modal-buy');
  },
  onMatchEnd: (res) => {
    rating = Math.max(100, rating + (res.won ? (prefs.rankedMode === 'duel' ? 12 : prefs.rankedMode === 'duo' ? 18 : 25) : (prefs.rankedMode === 'duel' ? 10 : prefs.rankedMode === 'duo' ? 15 : 20)) * (res.won ? 1 : -1));
    localStorage.setItem(RATING_KEY, String(rating)); updateRank();
    const elRes = document.getElementById('end-result');
    elRes.textContent = res.won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ';
    elRes.classList.toggle('defeat', !res.won);
    document.getElementById('end-score').textContent = `CT ${res.scoreCt} : ${res.scoreT} T`;
    document.getElementById('end-kills').textContent = res.stats.kills;
    document.getElementById('end-deaths').textContent = res.stats.deaths;
    document.getElementById('end-hs').textContent = res.stats.headshots;
    document.getElementById('end-plants').textContent = res.stats.plants;
    updateMenuStats();
    showModal('modal-match-end');
  },
  onHud: (s) => {
    document.getElementById('crosshair').style.setProperty('--ch-spread', `${prefs.crosshairDynamic ? Math.round((s.shotSpread || 0) * 140) : 0}px`);
    document.getElementById('hud-hp').textContent = s.hp;
    document.getElementById('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, s.hp))}%`;
    document.getElementById('hud-armor').textContent = s.armor;
    document.getElementById('hud-armor-bar').style.width = `${Math.max(0, Math.min(100, s.armor))}%`;
    document.getElementById('hud-cash').textContent = `$${s.cash}`;
    document.getElementById('hud-ammo').textContent = s.reloading ? '...' : s.ammo;
    document.getElementById('hud-reserve').textContent = s.reserve;
    document.getElementById('zone-label').textContent = s.zone;
    document.getElementById('score-ct').textContent = s.scoreCt;
    document.getElementById('score-t').textContent = s.scoreT;

    const timerBox = document.getElementById('timer-box');
    timerBox.classList.toggle('planted', s.phase === 'planted');
    const phaseMap = {
      buy: `ЗАКУПКА · Р${s.roundNum}`,
      live: `РАУНД ${s.roundNum}`,
      planted: 'БОМБА C4',
      postRound: 'ИТОГ РАУНДА',
      matchEnd: 'ФИНАЛ'
    };
    document.getElementById('timer-phase').textContent = phaseMap[s.phase] || '';
    document.getElementById('timer-val').textContent = formatTime(s.timer);

    // Alive pips
    const squadSize = prefs.rankedMode === 'duel' ? 1 : prefs.rankedMode === 'duo' ? 2 : 5;
    renderPips('pips-ct', s.aliveCt, squadSize, 'ct');
    renderPips('pips-t', s.aliveT, squadSize, 't');

    // Bomb contextual buttons
    if (s.canPlant) {
      btnBomb.classList.remove('hidden');
      btnBombIcon.textContent = '💣';
      btnBombText.textContent = 'СТАВИТЬ';
    } else if (s.canDefuse) {
      btnBomb.classList.remove('hidden');
      btnBombIcon.textContent = '🛡';
      btnBombText.textContent = 'САПЁР';
    } else {
      btnBomb.classList.add('hidden');
    }
    btnPickup.classList.toggle('hidden', !s.canPickup);

    // Bomb progress ring
    const prog = Math.max(s.plantProgress, s.defuseProgress);
    if (prog > 0) {
      bombProgress.classList.remove('hidden');
      bpFill.style.strokeDashoffset = String(264 * (1 - Math.min(1, prog)));
      bpLabel.textContent = s.plantProgress > 0 ? 'ЗАКЛАДКА' : 'СНЯТИЕ';
    } else {
      bombProgress.classList.add('hidden');
    }

    // Damage & flash overlays
    damageVignette.style.opacity = String(s.damageFlash);
    flashOverlay.style.opacity = String(s.whiteFlash);
    if (s.damageArcAngle !== null && s.damageArcAngle !== undefined) {
      damageArc.style.opacity = '1';
      damageArc.style.transform = `rotate(${-s.damageArcAngle}rad)`;
    } else {
      damageArc.style.opacity = '0';
    }

    // Spectate overlay
    spectateBar.classList.toggle('hidden', s.alive || s.phase === 'matchEnd');
    if (!s.alive) spectateName.textContent = s.spectateName ? `Наблюдение: ${s.spectateName}` : 'Вы выбыли';
  }
});

function renderPips(id, alive, total, team) {
  const el = document.getElementById(id);
  if (!el) return;
  let html = '';
  for (let i = 0; i < total; i++) {
    html += `<span class="pip ${team} ${i < alive ? 'alive' : ''}"></span>`;
  }
  el.innerHTML = html;
}

// Mobile Touch Controls & Custom HUD Layout Manager
const hudLayout = new HudLayoutManager();

const touch = new TouchControls({
  onInteract: () => engine.unlockAudio(),
  onLook: (dyaw, dpitch) => engine.applyLook(dyaw, dpitch),
  onFireStart: () => engine.triggerFireTap(),
  onAds: () => engine.toggleAds(),
  onReload: () => engine.triggerReload(),
  onJump: () => engine.triggerJump(),
  onCrouch: (flag) => engine.setCrouch(flag),
  onPickupBomb: () => engine.pickupDroppedBomb()
});

function openHudEditor(fromModalId) {
  const wasInMenu = engine.mode === 'menu';
  hideModal(fromModalId);
  if (wasInMenu) mainMenu.classList.add('hidden');
  touch.reset();
  touch.setEnabled(false);

  hudLayout.openEditor(() => {
    touch.setEnabled(true);
    if (wasInMenu) {
      hud.classList.add('hidden');
      mainMenu.classList.remove('hidden');
    }
    showModal(fromModalId);
  });
}

// Sync touch state into engine every animation frame
function syncInput() {
  engine.input.moveX = touch.moveX;
  engine.input.moveY = touch.moveY;
  engine.input.firing = touch.firing;
  engine.input.bombHolding = touch.bombHolding;
  requestAnimationFrame(syncInput);
}
requestAnimationFrame(syncInput);

// Apply initial preferences
function applyPrefs() {
  touch.setSensitivity(prefs.sens);
  hudLayout.setGlobalScale(prefs.scale);
  engine.setFov(prefs.fov);
  engine.setAutoFire(prefs.autoFire);
  engine.setSoundEnabled(prefs.sound);

  document.getElementById('set-sens').value = prefs.sens;
  document.getElementById('val-sens').textContent = prefs.sens.toFixed(1);
  document.getElementById('set-fov').value = prefs.fov;
  document.getElementById('val-fov').textContent = `${prefs.fov}°`;
  document.getElementById('set-scale').value = prefs.scale;
  document.getElementById('val-scale').textContent = `${Math.round(prefs.scale * 100)}%`;
  document.getElementById('set-autofire').checked = prefs.autoFire;
  document.getElementById('set-sound').checked = prefs.sound;

  document.querySelectorAll('.team-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.team === prefs.team);
  });
  document.querySelectorAll('.diff-btn').forEach((b) => {
    const target = b.dataset.ai === 'ally' ? prefs.allyDiff : prefs.enemyDiff;
    b.classList.toggle('active', b.dataset.diff === target);
  });
}

function updateMenuStats() {
  const s = engine.getTotalStats();
  document.getElementById('stat-wins').textContent = s.wins;
  document.getElementById('stat-kills').textContent = s.kills;
}

applyPrefs();
updateMenuStats();

// ====== Menu Bindings ======
document.querySelectorAll('.team-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    prefs.team = btn.dataset.team;
    savePrefs(prefs);
    applyPrefs();
  });
});

document.querySelectorAll('.rank-mode').forEach((btn) => btn.addEventListener('click', () => {
  prefs.rankedMode=btn.dataset.mode; document.querySelectorAll('.rank-mode').forEach(x=>x.classList.toggle('active',x===btn)); savePrefs(prefs);
}));

document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.ai === 'ally') prefs.allyDiff = btn.dataset.diff;
    else prefs.enemyDiff = btn.dataset.diff;
    savePrefs(prefs);
    engine.setAiDifficulty(prefs.enemyDiff, prefs.allyDiff);
    applyPrefs();
  });
});

let queueTimer=null, acceptTimer=null, queueSeconds=0, acceptedMatch=false, matchMap='dust', matchTeam='ct', matchDiff='easy';
const queueModal=document.getElementById('matchmaking-modal');
function closeQueue(){clearInterval(queueTimer);clearInterval(acceptTimer);queueModal.classList.add('hidden');document.getElementById('match-found').classList.add('hidden');document.getElementById('matchmaking-search').classList.remove('hidden');acceptedMatch=false;}
function beginRankedMatch(){closeQueue();engine.unlockAudio();mainMenu.classList.add('hidden');hud.classList.remove('hidden');touch.reset();const title=rankedMaps[prefs.rankedMode].find(x=>x[0]===matchMap)?.[1]||'LOWSTRIKE';document.getElementById('active-map-label').textContent=`${title.toUpperCase()} · ${matchTeam==='ct'?'CT':'T'}`;engine.startMatch(matchTeam,matchDiff,matchDiff,prefs.rankedMode,matchMap);}
document.getElementById('btn-play').addEventListener('click',()=>{
  queueModal.classList.remove('hidden');document.getElementById('matchmaking-search').classList.remove('hidden');document.getElementById('match-found').classList.add('hidden');
  document.getElementById('matchmaking-title').textContent='ПОИСК МАТЧА';queueSeconds=0;clearInterval(queueTimer);queueTimer=setInterval(()=>{queueSeconds++;document.getElementById('matchmaking-time').textContent=`00:${String(queueSeconds).padStart(2,'0')}`;if(queueSeconds>=3){clearInterval(queueTimer);const options=rankedMaps[prefs.rankedMode];[matchMap]=options[Math.floor(Math.random()*options.length)];matchTeam=Math.random()<.5?'ct':'t';matchDiff=rating>=1500?'hard':rating>=500?'normal':'easy';document.getElementById('match-map-name').textContent=`НАЙДЕН МАТЧ · ${options.find(x=>x[0]===matchMap)[1]}`;document.getElementById('match-ready-list').innerHTML=['ACE_KZ','smoke_7','Mira','Nomad','Karat','BALA','RushB','S1mpleKZ','Kaktus'].map(n=>`<span class="ready">✓ ${n}</span>`).join('');document.getElementById('matchmaking-search').classList.add('hidden');document.getElementById('match-found').classList.remove('hidden');document.getElementById('ready-count').textContent='9/10';let left=15;clearInterval(acceptTimer);acceptTimer=setInterval(()=>{left--;document.getElementById('accept-countdown').textContent=`Подтвердите готовность · ${left} сек`;if(left<=0)closeQueue()},1000);}},1000);
});
document.getElementById('btn-accept-match').addEventListener('click',()=>{if(acceptedMatch)return;acceptedMatch=true;document.getElementById('ready-count').textContent='10/10';document.getElementById('matchmaking-title').textContent='МАТЧ ПРИНЯТ';setTimeout(beginRankedMatch,900)});
document.getElementById('matchmaking-close').addEventListener('click',closeQueue);

// Weapon slot buttons
document.querySelectorAll('.wslot').forEach((btn) => {
  const select = (e) => {
    e.preventDefault();
    engine.selectSlot(btn.dataset.slot);
  };
  btn.addEventListener('touchstart', select, { passive: false });
  btn.addEventListener('click', select);
});

// Buy Menu
function renderBuyMenu() {
  const grid = document.getElementById('buy-grid');
  document.getElementById('buy-cash').textContent = `$${engine.player.cash}`;
  document.getElementById('buy-phase-note').textContent =
    engine.phase === 'buy' ? 'Время закупки открыто' : 'Доступно в начале раунда';
  grid.innerHTML = '';

  engine.getBuyItems().forEach((item) => {
    const canAfford = engine.player.cash >= item.price && engine.phase === 'buy';
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `buy-card ${item.owned ? 'owned' : ''}`;
    card.disabled = item.owned || !canAfford;
    card.innerHTML = `
      <span class="bc-cat">${item.category}</span>
      <span class="bc-name">${item.name}</span>
      <span class="bc-desc">${item.desc}</span>
      <span class="bc-price">${item.owned ? 'КУПЛЕНО' : `$${item.price}`}</span>
    `;
    card.addEventListener('click', () => {
      if (engine.buyItem(item.id)) renderBuyMenu();
    });
    grid.appendChild(card);
  });
}

document.getElementById('btn-buy-hud').addEventListener('click', () => {
  renderBuyMenu();
  showModal('modal-buy');
});

// Armory preview
function renderArmory() {
  const grid = document.getElementById('armory-grid');
  grid.innerHTML = '';
  ['ak47', 'm4a1', 'mp5', 'awp', 'deagle', 'usp', 'glock'].forEach((id) => {
    const w = WEAPONS[id];
    const dmgPct = Math.min(100, Math.round((w.damage / 112) * 100));
    const rpmPct = Math.min(100, Math.round((0.075 / w.fireRate) * 100));
    const card = document.createElement('div');
    card.className = 'buy-card';
    card.innerHTML = `
      <span class="bc-cat">${w.category}</span>
      <span class="bc-name">${w.name}</span>
      <span class="bc-desc">${w.desc}</span>
      <small style="font-size:9px;color:#b6c0cf;margin-top:4px">Урон</small>
      <div class="armory-stat"><i style="width:${dmgPct}%"></i></div>
      <small style="font-size:9px;color:#b6c0cf">Скорострельность</small>
      <div class="armory-stat"><i style="width:${rpmPct}%"></i></div>
      <span class="bc-price">${w.price ? `$${w.price}` : 'БАЗОВЫЕ'}</span>
    `;
    grid.appendChild(card);
  });
}

document.getElementById('btn-armory').addEventListener('click', () => {
  renderArmory();
  showModal('modal-armory');
});

document.getElementById('btn-settings').addEventListener('click', () => showModal('modal-settings'));
document.getElementById('btn-pause-settings').addEventListener('click', () => showModal('modal-settings'));
document.getElementById('btn-edit-hud').addEventListener('click', () => openHudEditor('modal-settings'));
document.getElementById('btn-pause-layout').addEventListener('click', () => openHudEditor('modal-pause'));
document.getElementById('btn-guide').addEventListener('click', () => showModal('modal-guide'));

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => hideModal(btn.dataset.close));
});

// Settings inputs
document.getElementById('set-sens').addEventListener('input', (e) => {
  prefs.sens = parseFloat(e.target.value);
  savePrefs(prefs);
  applyPrefs();
});
document.getElementById('set-fov').addEventListener('input', (e) => {
  prefs.fov = parseInt(e.target.value, 10);
  savePrefs(prefs);
  applyPrefs();
});
document.getElementById('set-scale').addEventListener('input', (e) => {
  prefs.scale = parseFloat(e.target.value);
  savePrefs(prefs);
  applyPrefs();
});
document.getElementById('set-autofire').addEventListener('change', (e) => {
  prefs.autoFire = e.target.checked;
  savePrefs(prefs);
  applyPrefs();
});
document.getElementById('set-sound').addEventListener('change', (e) => {
  prefs.sound = e.target.checked;
  savePrefs(prefs);
  applyPrefs();
});

const crosshair = document.getElementById('crosshair');
function applyCrosshairPrefs() {
  const vals = { length: ['crosshairLength', 'px'], width: ['crosshairWidth', 'px'], gap: ['crosshairGap', 'px'], dot: ['crosshairDot', 'px'] };
  for (const [name, [key, unit]] of Object.entries(vals)) {
    const input = document.getElementById(`set-crosshair-${name}`);
    const value = Number(prefs[key]);
    crosshair.style.setProperty(`--ch-${name}`, `${value}${unit}`);
    document.getElementById(`val-crosshair-${name}`).textContent = value;
    input.value = value;
    input.oninput = () => { prefs[key] = Number(input.value); savePrefs(prefs); applyCrosshairPrefs(); };
  }
  const dynamic = document.getElementById('set-crosshair-dynamic');
  dynamic.checked = prefs.crosshairDynamic;
  dynamic.onchange = () => { prefs.crosshairDynamic = dynamic.checked; savePrefs(prefs); };
}
applyCrosshairPrefs();

// Pause & Match End buttons
document.getElementById('btn-pause').addEventListener('click', () => {
  touch.reset();
  engine.setPaused(true);
  showModal('modal-pause');
});
document.getElementById('btn-resume').addEventListener('click', () => {
  hideModal('modal-pause');
  engine.setPaused(false);
});
document.getElementById('btn-restart').addEventListener('click', () => {
  hideModal('modal-pause');
  touch.reset();
  engine.startMatch(engine.playerTeam, engine.enemyDiffId, engine.allyDiffId, engine.rankedMode, engine.activeMapId);
});
document.getElementById('btn-menu').addEventListener('click', () => {
  hideModal('modal-pause');
  hideModal('modal-buy');
  scopeOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  updateMenuStats();
  touch.reset();
  engine.returnToMenu();
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  hideModal('modal-match-end');
  touch.reset(); document.getElementById('btn-play').click();
});
document.getElementById('btn-end-menu').addEventListener('click', () => {
  hideModal('modal-match-end');
  scopeOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  updateMenuStats();
  touch.reset();
  engine.returnToMenu();
});

document.getElementById('rotate-dismiss')?.addEventListener('click', () => {
  document.getElementById('rotate-hint')?.classList.add('dismissed');
});

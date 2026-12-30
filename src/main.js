import './styles.css';
import { WEAPONS, GAME_MODES } from './game/constants.js';
import { getSkinsForWeapon, getEquippedSkin, setEquippedSkin, getSkinDef, getRarityDef } from './game/skins.js';
import {
  getCoins,
  addCoins,
  ownsSkin,
  getSkinPrice,
  getSellPrice,
  buySkin,
  sellSkin,
  listOwnedNonDefault,
  computeMatchCoinReward
} from './game/market.js';
import { MAPS } from './game/mapData.js';
import { RANK_TIERS, getRankFromElo } from './game/ranks.js';
import { CrosshairManager, CROSSHAIR_COLORS } from './game/crosshair.js';
import { LowStrikeEngine } from './game/engine.js';
import { TouchControls } from './game/touchControls.js';
import { HudLayoutManager } from './game/hudLayout.js';
import { LanTransport, LAN_PORT } from './game/lanClient.js';

// Saved user preferences
const PREFS_KEY = 'lowstrike_prefs';
const defaultPrefs = {
  queue: 'casual', // 'casual' | 'ranked'
  mode: 'competitive',
  mapId: 'dust2_comp',
  team: 'ct',
  enemyDiff: 'normal',
  allyDiff: 'normal',
  sens: 1.1,
  fov: 76,
  scale: 1.0,
  autoFire: false,
  sound: true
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

const crosshairMgr = new CrosshairManager();

// Create engine
const engine = new LowStrikeEngine(canvas, {
  onBanner: showBanner,
  onScope: (active) => {
    scopeOverlay.classList.toggle('hidden', !active);
    // Hide custom crosshair while looking through the static 2-line sniper scope
    document.getElementById('crosshair')?.classList.toggle('hidden', !!active);
  },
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
    const elRes = document.getElementById('end-result');
    elRes.textContent = res.won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ';
    elRes.classList.toggle('defeat', !res.won);
    const coinsEarned = computeMatchCoinReward({
      won: !!res.won,
      isRanked: !!res.isRanked,
      kills: res.stats?.kills || 0
    });
    addCoins(coinsEarned);
    document.getElementById('end-score').textContent = `${res.modeLabel || ''} · ${res.mapName || ''} · CT ${res.scoreCt} : ${res.scoreT} T · +${coinsEarned} 🪙`;
    document.getElementById('end-kills').textContent = res.stats.kills;
    document.getElementById('end-deaths').textContent = res.stats.deaths;
    document.getElementById('end-hs').textContent = res.stats.headshots;
    document.getElementById('end-plants').textContent = res.stats.plants;

    // Populate Ranked Elo card (only show Elo change for Ranked matches!)
    const rankCard = document.getElementById('end-rank-card');
    if (res.isRanked && res.rankAfter) {
      rankCard?.classList.remove('hidden');
      const rIcon = document.getElementById('end-rank-icon');
      const rName = document.getElementById('end-rank-name');
      const rMode = document.getElementById('end-rank-mode');
      const rDelta = document.getElementById('end-elo-delta');
      const rTotal = document.getElementById('end-elo-total');
      const rBar = document.getElementById('end-elo-bar');
      const rPromo = document.getElementById('end-promo');

      rIcon.textContent = res.rankAfter.icon;
      rIcon.style.color = res.rankAfter.color;
      rName.textContent = res.rankAfter.name;
      rName.style.color = res.rankAfter.color;
      rMode.textContent = res.modeLabel || '';
      const sign = res.eloDelta >= 0 ? '+' : '';
      rDelta.textContent = `${sign}${res.eloDelta} ELO`;
      rDelta.className = res.eloDelta >= 0 ? 'elo-up' : 'elo-down';
      rTotal.textContent = res.rankAfter.nextElo
        ? `${res.eloAfter} / ${res.rankAfter.nextElo} Elo`
        : `${res.eloAfter} Elo (MAX)`;
      rBar.style.width = `${res.rankAfter.progress}%`;
      rBar.style.background = res.rankAfter.color;
      rPromo.classList.toggle('hidden', !res.promoted);
    } else if (rankCard) {
      rankCard.classList.remove('hidden');
      document.getElementById('end-rank-icon').textContent = '🎯';
      document.getElementById('end-rank-icon').style.color = '#6ab0ff';
      document.getElementById('end-rank-name').textContent = 'Обычная игра';
      document.getElementById('end-rank-name').style.color = '#ffffff';
      document.getElementById('end-rank-mode').textContent = res.modeLabel || '';
      const rDelta = document.getElementById('end-elo-delta');
      rDelta.textContent = '0 ELO';
      rDelta.className = '';
      document.getElementById('end-elo-total').textContent = 'Рейтинг не меняется';
      document.getElementById('end-elo-bar').style.width = '100%';
      document.getElementById('end-elo-bar').style.background = '#6ab0ff';
      document.getElementById('end-promo').classList.add('hidden');
    }

    updateMenuStats();
    showModal('modal-match-end');
  },
  onHud: (s) => {
    document.getElementById('hud-hp').textContent = s.hp;
    document.getElementById('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, s.hp))}%`;
    document.getElementById('hud-armor').textContent = s.armor;
    document.getElementById('hud-armor-bar').style.width = `${Math.max(0, Math.min(100, s.armor))}%`;
    document.getElementById('hud-cash').textContent = `$${s.cash}`;
    document.getElementById('btn-buy-hud')?.classList.toggle('hidden', prefs.mode === 'duel');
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

    // Alive pips (dynamic per mode: 5v5, 2v2, 1v1)
    renderPips('pips-ct', s.aliveCt, s.teamSize || 5, 'ct');
    renderPips('pips-t', s.aliveT, s.teamSize || 5, 't');

    // Dynamic crosshair expansion synced with movement/jump/spray
    crosshairMgr.setDynamicSpread(s.dynamicSpread || 0);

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
  onInspect: () => engine.triggerInspect(),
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

function renderMapSelector() {
  const modeCfg = GAME_MODES[prefs.mode] || GAME_MODES.competitive;
  if (!modeCfg.maps.includes(prefs.mapId)) {
    prefs.mapId = modeCfg.maps[0];
    savePrefs(prefs);
  }
  const wrap = document.getElementById('map-selector');
  if (!wrap) return;
  wrap.innerHTML = '';
  modeCfg.maps.forEach((mId) => {
    const m = MAPS[mId];
    if (!m) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `map-pill ${mId === prefs.mapId ? 'active' : ''}`;
    btn.textContent = m.short;
    btn.addEventListener('click', () => {
      prefs.mapId = mId;
      savePrefs(prefs);
      renderMapSelector();
    });
    wrap.appendChild(btn);
  });

  // Update contextual labels for mode (hide ally difficulty in 1v1 duel)
  const allyLine = document.getElementById('ally-diff-line');
  if (allyLine) allyLine.classList.toggle('hidden', prefs.mode === 'duel');
  const ctSub = document.getElementById('team-ct-sub');
  const tSub = document.getElementById('team-t-sub');
  if (prefs.mode === 'duel') {
    if (ctSub) ctSub.textContent = '1×1 без бомбы';
    if (tSub) tSub.textContent = '1×1 без бомбы';
  } else if (prefs.mode === 'tdm') {
    if (ctSub) ctSub.textContent = 'Командный бой';
    if (tSub) tSub.textContent = 'Без бомбы';
  } else if (prefs.mode === 'wingman') {
    if (ctSub) ctSub.textContent = 'Защита точки';
    if (tSub) tSub.textContent = 'Атака 1 точки';
  } else {
    if (ctSub) ctSub.textContent = 'Защита A и B';
    if (tSub) tSub.textContent = 'Атака A / B';
  }
}

function updateMenuRankBadge() {
  const rData = engine.getRankedData();
  const slot = rData[prefs.mode] || { elo: 100 };
  const r = getRankFromElo(slot.elo);
  const icon = document.getElementById('mr-icon');
  const name = document.getElementById('mr-name');
  const elo = document.getElementById('mr-elo');
  const fill = document.getElementById('mr-fill');
  if (icon) { icon.textContent = r.icon; icon.style.color = r.color; }
  if (name) { name.textContent = r.name; name.style.color = r.color; }
  if (elo) elo.textContent = `${r.elo} Elo`;
  if (fill) { fill.style.width = `${r.progress}%`; fill.style.background = r.color; }
}

function renderRanksModal() {
  const rData = engine.getRankedData();
  const sum = document.getElementById('ranks-mode-summary');
  if (sum) {
    sum.innerHTML = ['competitive', 'wingman', 'tdm', 'duel'].map((id) => {
      const m = GAME_MODES[id];
      const rk = getRankFromElo(rData[id]?.elo || 100);
      return `<span>${m.short}: <b style="color:${rk.color}">${rk.name} (${rk.elo})</b></span>`;
    }).join('');
  }
  const activeElo = rData[prefs.mode]?.elo || 100;
  const activeRank = getRankFromElo(activeElo);
  const grid = document.getElementById('ranks-ladder');
  if (!grid) return;
  grid.innerHTML = '';
  [...RANK_TIERS].reverse().forEach((t) => {
    const isCur = t.name === activeRank.name;
    const rangeTxt = t.max === Infinity ? `${t.min}+ Elo` : `${t.min}–${t.max} Elo`;
    const el = document.createElement('div');
    el.className = `rank-tile ${isCur ? 'current' : ''}`;
    if (isCur) el.style.borderColor = t.color;
    el.innerHTML = `
      <span class="rt-icon" style="color:${t.color}">${t.icon}</span>
      <div>
        <b style="color:${t.color}">${t.name}</b>
        <small>${rangeTxt}</small>
      </div>
    `;
    grid.appendChild(el);
  });
}

// Custom Crosshair Modal bindings
function syncCrosshairUi() {
  const c = crosshairMgr.config;
  document.getElementById('ch-mode-static')?.classList.toggle('active', !c.dynamic);
  document.getElementById('ch-mode-dynamic')?.classList.toggle('active', c.dynamic);

  document.getElementById('ch-len').value = c.length;
  document.getElementById('ch-len-val').textContent = c.length;
  document.getElementById('ch-thick').value = c.thickness;
  document.getElementById('ch-thick-val').textContent = c.thickness;
  document.getElementById('ch-gap').value = c.gap;
  document.getElementById('ch-gap-val').textContent = c.gap;
  document.getElementById('ch-dot').value = c.dotSize;
  document.getElementById('ch-dot-val').textContent = c.dotSize === 0 ? 'Выкл' : c.dotSize;
  document.getElementById('ch-outline').checked = !!c.outline;

  const colorsEl = document.getElementById('ch-colors');
  if (colorsEl) {
    colorsEl.innerHTML = '';
    CROSSHAIR_COLORS.forEach((col) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = `ch-swatch ${c.color === col ? 'active' : ''}`;
      sw.style.background = col;
      sw.addEventListener('click', () => {
        crosshairMgr.update({ color: col });
        syncCrosshairUi();
      });
      colorsEl.appendChild(sw);
    });
  }
}

document.getElementById('ch-mode-static')?.addEventListener('click', () => {
  crosshairMgr.update({ dynamic: false });
  syncCrosshairUi();
});
document.getElementById('ch-mode-dynamic')?.addEventListener('click', () => {
  crosshairMgr.update({ dynamic: true });
  syncCrosshairUi();
  crosshairMgr.pulsePreview();
});
document.getElementById('ch-len')?.addEventListener('input', (e) => {
  crosshairMgr.update({ length: parseInt(e.target.value, 10) });
  syncCrosshairUi();
});
document.getElementById('ch-thick')?.addEventListener('input', (e) => {
  crosshairMgr.update({ thickness: parseInt(e.target.value, 10) });
  syncCrosshairUi();
});
document.getElementById('ch-gap')?.addEventListener('input', (e) => {
  crosshairMgr.update({ gap: parseInt(e.target.value, 10) });
  syncCrosshairUi();
});
document.getElementById('ch-dot')?.addEventListener('input', (e) => {
  crosshairMgr.update({ dotSize: parseInt(e.target.value, 10) });
  syncCrosshairUi();
});
document.getElementById('ch-outline')?.addEventListener('change', (e) => {
  crosshairMgr.update({ outline: e.target.checked });
});
document.getElementById('ch-test-btn')?.addEventListener('click', () => crosshairMgr.pulsePreview());
document.getElementById('ch-bg-btn')?.addEventListener('click', () => {
  document.getElementById('ch-preview-box')?.classList.toggle('dark');
});
document.getElementById('ch-reset')?.addEventListener('click', () => {
  crosshairMgr.reset();
  syncCrosshairUi();
});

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

  document.querySelectorAll('.queue-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.queue === prefs.queue);
  });
  const isRanked = prefs.queue === 'ranked';
  document.getElementById('ranked-random-note')?.classList.toggle('hidden', !isRanked);
  document.getElementById('map-selector')?.classList.toggle('hidden', isRanked);
  document.getElementById('team-selector')?.classList.toggle('hidden', isRanked);

  document.querySelectorAll('.mode-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === prefs.mode);
  });
  document.querySelectorAll('.team-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.team === prefs.team);
  });
  document.querySelectorAll('.diff-btn[data-ai]').forEach((b) => {
    const target = b.dataset.ai === 'ally' ? prefs.allyDiff : prefs.enemyDiff;
    b.classList.toggle('active', b.dataset.diff === target);
  });
  renderMapSelector();
  updateMenuRankBadge();
}

function updateMenuStats() {
  const s = engine.getTotalStats();
  document.getElementById('stat-wins').textContent = s.wins;
  document.getElementById('stat-kills').textContent = s.kills;
  updateMenuRankBadge();
}

applyPrefs();
syncCrosshairUi();
updateMenuStats();

// ====== Menu Bindings ======
document.querySelectorAll('.queue-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    prefs.queue = btn.dataset.queue === 'ranked' ? 'ranked' : 'casual';
    savePrefs(prefs);
    applyPrefs();
  });
});

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    prefs.mode = btn.dataset.mode;
    const modeCfg = GAME_MODES[prefs.mode];
    if (modeCfg && !modeCfg.maps.includes(prefs.mapId)) {
      prefs.mapId = modeCfg.maps[0];
    }
    savePrefs(prefs);
    applyPrefs();
  });
});

document.querySelectorAll('.team-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    prefs.team = btn.dataset.team;
    savePrefs(prefs);
    applyPrefs();
  });
});

document.querySelectorAll('.diff-btn[data-ai]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.ai === 'ally') prefs.allyDiff = btn.dataset.diff;
    else prefs.enemyDiff = btn.dataset.diff;
    savePrefs(prefs);
    engine.setAiDifficulty(prefs.enemyDiff, prefs.allyDiff);
    applyPrefs();
  });
});

document.getElementById('btn-play').addEventListener('click', () => {
  engine.unlockAudio();
  mainMenu.classList.add('hidden');
  hud.classList.remove('hidden');
  touch.reset();
  engine.startMatch(prefs.team, prefs.enemyDiff, prefs.allyDiff, prefs.mode, prefs.mapId, prefs.queue === 'ranked');
});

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

function syncCoinCounters() {
  const c = getCoins();
  const elTop = document.getElementById('stat-coins');
  const elArm = document.getElementById('armory-coins');
  const elMkt = document.getElementById('market-coins');
  if (elTop) elTop.textContent = c;
  if (elArm) elArm.textContent = c;
  if (elMkt) elMkt.textContent = c;
}

// Armory preview + weapon/knife skin selector (respects Market ownership)
const ARMORY_WEAPONS = ['knife', 'ak47', 'm4a1', 'mp5', 'awp', 'deagle', 'usp', 'glock'];

function renderArmory() {
  syncCoinCounters();
  const grid = document.getElementById('armory-grid');
  grid.innerHTML = '';
  ARMORY_WEAPONS.forEach((id) => {
    const w = WEAPONS[id];
    const skins = getSkinsForWeapon(id);
    let activeSkinId = getEquippedSkin(id);
    if (!ownsSkin(id, activeSkinId)) {
      activeSkinId = 'default';
      setEquippedSkin(id, 'default');
    }
    const activeSkin = getSkinDef(id, activeSkinId);
    const activeRarity = getRarityDef(activeSkin.rarity);
    const dmgPct = Math.min(100, Math.round((w.damage / 112) * 100));
    const rpmPct = Math.min(100, Math.round((0.075 / w.fireRate) * 100));
    const card = document.createElement('div');
    card.className = 'buy-card armory-card';
    card.innerHTML = `
      <span class="bc-cat">${w.category}</span>
      <span class="bc-name">${w.name}</span>
      <span class="skin-active-name rarity-${activeRarity.id}">${activeSkin.name} · ${activeRarity.label}${activeRarity.id === 'legendary' ? ' ✨' : ''}</span>
      <div class="skin-row" role="group" aria-label="Скины ${w.name}"></div>
      <small style="font-size:9px;color:#b6c0cf;margin-top:4px">Урон</small>
      <div class="armory-stat"><i style="width:${dmgPct}%"></i></div>
      <small style="font-size:9px;color:#b6c0cf">Скорострельность</small>
      <div class="armory-stat"><i style="width:${rpmPct}%"></i></div>
      <span class="bc-price">${w.price ? `$${w.price}` : 'БАЗОВЫЕ'}</span>
    `;
    const row = card.querySelector('.skin-row');
    skins.forEach((s) => {
      const rar = getRarityDef(s.rarity);
      const owned = ownsSkin(id, s.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skin-swatch rarity-${rar.id}${s.id === activeSkinId ? ' active' : ''}${owned ? '' : ' locked'}`;
      btn.style.background = s.swatch;
      btn.title = owned ? `${s.name} (${rar.label})` : `${s.name} (${rar.label}) · ${getSkinPrice(id, s.id)} 🪙 — купить на рынке`;
      btn.setAttribute('aria-label', btn.title);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!owned) {
          hideModal('modal-armory');
          marketTab = 'buy';
          marketFilter = id === 'knife' ? 'knife' : rar.id;
          showMarketNotice(`${w.name} · ${s.name} — можно купить на рынке за ${getSkinPrice(id, s.id)} 🪙`);
          openMarket();
          return;
        }
        setEquippedSkin(id, s.id);
        engine?.refreshViewModelSkin?.();
        renderArmory();
      });
      row.appendChild(btn);
    });
    grid.appendChild(card);
  });
}

// Market (Coins & Skins Shop)
let marketTab = 'buy';
let marketFilter = 'all';
let marketNoticeTimer = null;

function showMarketNotice(msg, isError = false) {
  const el = document.getElementById('market-notice');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden', 'err');
  if (isError) el.classList.add('err');
  clearTimeout(marketNoticeTimer);
  marketNoticeTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function renderMarket() {
  syncCoinCounters();
  const grid = document.getElementById('market-grid');
  const filters = document.getElementById('market-filters');
  if (!grid) return;

  document.querySelectorAll('.market-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.mtab === marketTab);
  });
  document.querySelectorAll('.mf-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mfilter === marketFilter);
  });
  filters?.classList.toggle('hidden', marketTab !== 'buy');

  grid.innerHTML = '';
  const coins = getCoins();

  if (marketTab === 'buy') {
    const items = [];
    ARMORY_WEAPONS.forEach((wId) => {
      const skins = getSkinsForWeapon(wId);
      skins.forEach((s) => {
        if (s.id === 'default' || s.rarity === 'common') return;
        if (marketFilter === 'knife' && wId !== 'knife') return;
        if (marketFilter !== 'all' && marketFilter !== 'knife' && s.rarity !== marketFilter) return;
        items.push({ weaponId: wId, skin: s });
      });
    });

    items.forEach(({ weaponId, skin }) => {
      const w = WEAPONS[weaponId];
      const rar = getRarityDef(skin.rarity);
      const owned = ownsSkin(weaponId, skin.id);
      const equipped = getEquippedSkin(weaponId) === skin.id;
      const price = getSkinPrice(weaponId, skin.id);
      const card = document.createElement('div');
      card.className = `market-card rarity-${rar.id}`;
      card.innerHTML = `
        <div class="mc-swatch rarity-${rar.id}" style="background:${skin.swatch}"></div>
        <div class="mc-meta">
          <span class="mc-weapon">${w.name}</span>
          <b class="mc-name">${skin.name}</b>
          <span class="mc-rar rarity-${rar.id}">${rar.label}${rar.id === 'legendary' ? ' ✨' : ''}</span>
        </div>
        <button type="button" class="mc-btn${owned ? (equipped ? ' is-equipped' : ' is-owned') : (coins < price ? ' is-poor' : '')}">
          ${owned ? (equipped ? 'Надет' : 'Надеть') : `Купить · ${price} 🪙`}
        </button>
      `;
      const btn = card.querySelector('.mc-btn');
      btn.addEventListener('click', () => {
        if (owned) {
          setEquippedSkin(weaponId, skin.id);
          engine?.refreshViewModelSkin?.();
          showMarketNotice(`Надет: ${w.name} · ${skin.name}`);
          renderMarket();
          return;
        }
        const res = buySkin(weaponId, skin.id);
        if (!res.ok) {
          showMarketNotice(res.reason, true);
          return;
        }
        engine?.refreshViewModelSkin?.();
        showMarketNotice(`Куплено: ${w.name} · ${skin.name} (-${res.price} 🪙)`);
        renderMarket();
      });
      grid.appendChild(card);
    });
  } else {
    const ownedList = listOwnedNonDefault();
    if (!ownedList.length) {
      grid.innerHTML = '<div class="market-empty">У тебя пока нет купленных скинов для продажи.</div>';
      return;
    }
    ownedList.forEach(({ weaponId, skinId }) => {
      const w = WEAPONS[weaponId];
      if (!w) return;
      const skin = getSkinDef(weaponId, skinId);
      const rar = getRarityDef(skin.rarity);
      const payout = getSellPrice(weaponId, skinId);
      const card = document.createElement('div');
      card.className = `market-card rarity-${rar.id}`;
      card.innerHTML = `
        <div class="mc-swatch rarity-${rar.id}" style="background:${skin.swatch}"></div>
        <div class="mc-meta">
          <span class="mc-weapon">${w.name}</span>
          <b class="mc-name">${skin.name}</b>
          <span class="mc-rar rarity-${rar.id}">${rar.label}${rar.id === 'legendary' ? ' ✨' : ''}</span>
        </div>
        <button type="button" class="mc-btn is-sell">Продать · +${payout} 🪙</button>
      `;
      card.querySelector('.mc-btn').addEventListener('click', () => {
        const res = sellSkin(weaponId, skinId);
        if (!res.ok) {
          showMarketNotice(res.reason, true);
          return;
        }
        engine?.refreshViewModelSkin?.();
        showMarketNotice(`Продано: ${w.name} · ${skin.name} (+${res.payout} 🪙)`);
        renderMarket();
      });
      grid.appendChild(card);
    });
  }
}

function openMarket() {
  renderMarket();
  showModal('modal-market');
}

document.getElementById('btn-top-market')?.addEventListener('click', openMarket);
document.getElementById('btn-market')?.addEventListener('click', openMarket);
document.getElementById('btn-armory-market')?.addEventListener('click', () => {
  hideModal('modal-armory');
  openMarket();
});
document.querySelectorAll('.market-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    marketTab = tab.dataset.mtab || 'buy';
    renderMarket();
  });
});
document.querySelectorAll('.mf-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    marketFilter = btn.dataset.mfilter || 'all';
    renderMarket();
  });
});
syncCoinCounters();

document.getElementById('btn-armory').addEventListener('click', () => {
  renderArmory();
  showModal('modal-armory');
});

document.getElementById('btn-crosshair')?.addEventListener('click', () => {
  syncCrosshairUi();
  showModal('modal-crosshair');
});
document.getElementById('btn-settings-crosshair')?.addEventListener('click', () => {
  syncCrosshairUi();
  showModal('modal-crosshair');
});
document.getElementById('btn-pause-crosshair')?.addEventListener('click', () => {
  syncCrosshairUi();
  showModal('modal-crosshair');
});
document.getElementById('btn-ranks')?.addEventListener('click', () => {
  renderRanksModal();
  showModal('modal-ranks');
});
document.getElementById('menu-rank-pill')?.addEventListener('click', () => {
  renderRanksModal();
  showModal('modal-ranks');
});
document.getElementById('btn-settings')?.addEventListener('click', () => showModal('modal-settings'));
document.getElementById('btn-pause-settings')?.addEventListener('click', () => showModal('modal-settings'));
document.getElementById('btn-edit-hud')?.addEventListener('click', () => openHudEditor('modal-settings'));
document.getElementById('btn-pause-layout')?.addEventListener('click', () => openHudEditor('modal-pause'));
document.getElementById('btn-guide')?.addEventListener('click', () => showModal('modal-guide'));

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
  engine.startMatch(prefs.team, prefs.enemyDiff, prefs.allyDiff, prefs.mode, prefs.mapId, prefs.queue === 'ranked');
});
document.getElementById('btn-menu').addEventListener('click', () => {
  hideModal('modal-pause');
  hideModal('modal-buy');
  scopeOverlay.classList.add('hidden');
  document.getElementById('crosshair')?.classList.remove('hidden');
  hud.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  updateMenuStats();
  touch.reset();
  if (engine.isLan) leaveLanRoom();
  engine.returnToMenu();
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  hideModal('modal-match-end');
  touch.reset();
  if (engine.isLan) {
    if (lanState.role === 'host') startLanMatchHost();
    else showModal('modal-lan');
  } else {
    engine.startMatch(prefs.team, prefs.enemyDiff, prefs.allyDiff, prefs.mode, prefs.mapId, prefs.queue === 'ranked');
  }
});
document.getElementById('btn-end-menu').addEventListener('click', () => {
  hideModal('modal-match-end');
  scopeOverlay.classList.add('hidden');
  document.getElementById('crosshair')?.classList.remove('hidden');
  hud.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  updateMenuStats();
  touch.reset();
  if (engine.isLan) leaveLanRoom();
  engine.returnToMenu();
});

// =========================================================================
// OFFLINE LAN MULTIPLAYER LOBBY (Zero-internet Android Hotspot / Wi-Fi)
// =========================================================================
const lan = new LanTransport();
const LAN_NICK_KEY = 'lowstrike_lan_nick';
const lanNickInput = document.getElementById('lan-nick');
const lanStatusEl = document.getElementById('lan-status');
const lanRoomsEl = document.getElementById('lan-rooms-list');
const lanRosterEl = document.getElementById('lan-roster');
const lanLobbyEl = document.getElementById('lan-lobby');
const lanViewHostEl = document.getElementById('lan-view-host');
const lanViewJoinEl = document.getElementById('lan-view-join');
const lanTabsEl = document.getElementById('lan-tabs');

const lanState = {
  role: null,      // 'host' | 'client' | null
  selfId: 'host',
  hostIp: '',
  modeId: 'duel',
  mapId: 'duel_sand',
  fillBots: false,
  roster: [],      // [{ id, name, team }]
  rooms: new Map() // ip -> { ip, name, modeId, mapId, players, max, seenAt }
};

function getLanNick() {
  const v = (lanNickInput?.value || '').trim();
  const safe = v || 'PLAYER';
  try { localStorage.setItem(LAN_NICK_KEY, safe); } catch {}
  return safe.slice(0, 12);
}

try {
  const savedNick = localStorage.getItem(LAN_NICK_KEY);
  if (savedNick && lanNickInput) lanNickInput.value = savedNick;
} catch {}

function setLanStatus(msg) {
  if (lanStatusEl) lanStatusEl.textContent = msg || '';
}

function renderLanMapRow() {
  const modeCfg = GAME_MODES[lanState.modeId] || GAME_MODES.duel;
  if (!modeCfg.maps.includes(lanState.mapId)) lanState.mapId = modeCfg.maps[0];
  const row = document.getElementById('lan-map-row');
  if (!row) return;
  row.innerHTML = '';
  modeCfg.maps.forEach((mId) => {
    const m = MAPS[mId];
    if (!m) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `map-pill ${mId === lanState.mapId ? 'active' : ''}`;
    btn.textContent = m.short;
    btn.addEventListener('click', () => {
      lanState.mapId = mId;
      renderLanMapRow();
    });
    row.appendChild(btn);
  });
}

function renderLanRoster() {
  if (!lanRosterEl) return;
  lanRosterEl.innerHTML = '';
  lanState.roster.forEach((p) => {
    const chip = document.createElement('div');
    chip.className = `lan-player-chip ${p.team}`;
    const you = p.id === lanState.selfId ? ' (ВЫ)' : '';
    const crown = p.id === 'host' ? '👑 ' : '';
    chip.innerHTML = `<span>${crown}${p.name}${you}</span><span>${p.team.toUpperCase()}</span>`;
    lanRosterEl.appendChild(chip);
  });
}

function renderLanRooms() {
  if (!lanRoomsEl) return;
  const now = Date.now();
  for (const [ip, r] of lanState.rooms.entries()) {
    if (now - r.seenAt > 6000) lanState.rooms.delete(ip);
  }
  if (lanState.rooms.size === 0) {
    lanRoomsEl.innerHTML = '<div class="lan-empty">Поиск комнат в Wi-Fi / точке доступа…</div>';
    return;
  }
  lanRoomsEl.innerHTML = '';
  lanState.rooms.forEach((r) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lan-room-item';
    const modeShort = GAME_MODES[r.modeId]?.short || 'LAN';
    const mapName = MAPS[r.mapId]?.name || r.mapId;
    btn.innerHTML = `
      <div>
        <b>${r.name || 'Комната'}</b>
        <small>${r.ip} · ${modeShort} · ${mapName}</small>
      </div>
      <span class="lan-room-badge">${r.players || 1}/${r.max || 2}</span>
    `;
    btn.addEventListener('click', () => connectLanHost(r.ip));
    lanRoomsEl.appendChild(btn);
  });
}

function showLanLobby(show) {
  lanLobbyEl?.classList.toggle('hidden', !show);
  lanTabsEl?.classList.toggle('hidden', show);
  if (show) {
    lanViewHostEl?.classList.add('hidden');
    lanViewJoinEl?.classList.add('hidden');
    document.getElementById('btn-lan-start')?.classList.toggle('hidden', lanState.role !== 'host');
    document.getElementById('lan-role-label').textContent =
      lanState.role === 'host' ? 'ХОСТ · СКАЖИ ЭТОТ IP ДРУЗЬЯМ' : 'ПОДКЛЮЧЕНО К ХОСТУ';
    document.getElementById('lan-ip-display').textContent = lanState.hostIp || '—';
  }
}

function updateHostBeacon() {
  if (lanState.role !== 'host') return;
  const maxP = (GAME_MODES[lanState.modeId]?.teamSize || 1) * 2;
  lan.updateBeacon({
    name: getLanNick(),
    modeId: lanState.modeId,
    mapId: lanState.mapId,
    players: lanState.roster.length,
    max: maxP
  });
}

function broadcastLobbyState() {
  if (lanState.role !== 'host') return;
  lan.broadcast({
    t: 'lobby',
    modeId: lanState.modeId,
    mapId: lanState.mapId,
    fillBots: lanState.fillBots,
    roster: lanState.roster
  });
  updateHostBeacon();
  renderLanRoster();
}

function pickAutoTeam() {
  const ct = lanState.roster.filter((p) => p.team === 'ct').length;
  const t = lanState.roster.filter((p) => p.team === 't').length;
  return ct <= t ? 'ct' : 't';
}

function startLanMatchHost() {
  if (lanState.role !== 'host') return;
  hideModal('modal-lan');
  mainMenu.classList.add('hidden');
  hud.classList.remove('hidden');
  touch.reset();
  lan.stopDiscovery();
  engine.startLanMatch({
    transport: lan,
    role: 'host',
    selfId: 'host',
    selfName: getLanNick(),
    roster: lanState.roster,
    modeId: lanState.modeId,
    mapId: lanState.mapId,
    fillBots: lanState.fillBots
  });
}

async function createLanHost() {
  if (!lan.isAvailable()) {
    setLanStatus('Запусти LowStrike.apk на Android для создания офлайн LAN комнаты.');
    return;
  }
  lanState.role = 'host';
  lanState.selfId = 'host';
  lanState.fillBots = !!document.getElementById('lan-fill-bots')?.checked;
  lanState.roster = [{ id: 'host', name: getLanNick(), team: 'ct' }];
  setLanStatus('Запуск локального сервера…');
  try {
    const res = await lan.startHost({
      name: getLanNick(),
      modeId: lanState.modeId,
      mapId: lanState.mapId,
      players: 1,
      max: (GAME_MODES[lanState.modeId]?.teamSize || 1) * 2
    });
    lanState.hostIp = res.ip || '192.168.43.1';
    showLanLobby(true);
    renderLanRoster();
    setLanStatus(`Комната создана (${lanState.hostIp}:${LAN_PORT}). Ждём игроков…`);
  } catch (err) {
    lanState.role = null;
    setLanStatus(String(err?.message || err || 'Ошибка создания комнаты'));
  }
}

async function connectLanHost(ip) {
  const cleanIp = String(ip || '').trim();
  if (!cleanIp) {
    setLanStatus('Введи IP адрес хоста (например 192.168.43.1)');
    return;
  }
  if (!lan.isAvailable()) {
    setLanStatus('Запусти LowStrike.apk на Android для входа по LAN.');
    return;
  }
  setLanStatus(`Подключение к ${cleanIp}…`);
  lanState.role = 'client';
  lanState.hostIp = cleanIp;
  try {
    await lan.stopDiscovery();
    await lan.connect(cleanIp, LAN_PORT);
    lan.sendToHost({ t: 'hello', name: getLanNick() });
    showLanLobby(true);
    setLanStatus('Подключено! Ожидаем старт от хоста…');
  } catch (err) {
    lanState.role = null;
    setLanStatus(String(err?.message || err || 'Не удалось подключиться'));
    lan.startDiscovery();
  }
}

async function leaveLanRoom() {
  await lan.stopAll();
  lanState.role = null;
  lanState.roster = [];
  showLanLobby(false);
  lanViewHostEl?.classList.remove('hidden');
  document.getElementById('lan-tab-host')?.classList.add('active');
  document.getElementById('lan-tab-join')?.classList.remove('active');
  setLanStatus('');
}

// Native transport event listeners
lan.on('roomFound', (room) => {
  lanState.rooms.set(room.ip, { ...room, seenAt: Date.now() });
  renderLanRooms();
});

lan.on('clientConnected', ({ clientId }) => {
  if (lanState.role !== 'host') return;
  lanState.roster.push({ id: clientId, name: 'PLAYER', team: pickAutoTeam() });
  lan.sendToClient(clientId, {
    t: 'welcome',
    yourId: clientId,
    modeId: lanState.modeId,
    mapId: lanState.mapId,
    roster: lanState.roster
  });
  broadcastLobbyState();
});

lan.on('clientDisconnected', ({ clientId }) => {
  if (lanState.role !== 'host') return;
  lanState.roster = lanState.roster.filter((p) => p.id !== clientId);
  broadcastLobbyState();
  engine.handleLanDisconnect(clientId);
});

lan.on('disconnected', () => {
  if (lanState.role === 'client') {
    setLanStatus('Соединение с хостом потеряно');
    if (engine.isLan) {
      scopeOverlay.classList.add('hidden');
      hud.classList.add('hidden');
      mainMenu.classList.remove('hidden');
      engine.returnToMenu();
    }
    leaveLanRoom();
  }
});

lan.on('message', ({ from, msg }) => {
  if (!msg || !msg.t) return;

  // Lobby messages
  if (lanState.role === 'host') {
    if (msg.t === 'hello') {
      const p = lanState.roster.find((x) => x.id === from);
      if (p) {
        p.name = String(msg.name || 'PLAYER').slice(0, 12);
        broadcastLobbyState();
      }
      return;
    }
    if (msg.t === 'swapTeam') {
      const p = lanState.roster.find((x) => x.id === from);
      if (p) {
        p.team = p.team === 'ct' ? 't' : 'ct';
        broadcastLobbyState();
      }
      return;
    }
  } else if (lanState.role === 'client') {
    if (msg.t === 'welcome') {
      lanState.selfId = msg.yourId;
      lanState.modeId = msg.modeId || lanState.modeId;
      lanState.mapId = msg.mapId || lanState.mapId;
      lanState.roster = msg.roster || [];
      renderLanRoster();
      return;
    }
    if (msg.t === 'lobby') {
      lanState.modeId = msg.modeId || lanState.modeId;
      lanState.mapId = msg.mapId || lanState.mapId;
      lanState.roster = msg.roster || [];
      renderLanRoster();
      return;
    }
    if (msg.t === 'roundStart' && !engine.isLan) {
      hideModal('modal-lan');
      mainMenu.classList.add('hidden');
      hud.classList.remove('hidden');
      touch.reset();
      engine.startLanMatch({
        transport: lan,
        role: 'client',
        selfId: lanState.selfId,
        selfName: getLanNick(),
        roster: msg.roster || lanState.roster,
        modeId: msg.modeId || lanState.modeId,
        mapId: msg.mapId || lanState.mapId
      });
      engine.handleLanMessage(from, msg);
      return;
    }
  }

  // Forward match messages directly to the engine
  if (engine.isLan) engine.handleLanMessage(from, msg);
});

// LAN modal UI bindings
document.getElementById('btn-open-lan')?.addEventListener('click', () => {
  const avail = lan.isAvailable();
  document.getElementById('lan-unavailable')?.classList.toggle('hidden', avail);
  renderLanMapRow();
  showModal('modal-lan');
});

document.getElementById('btn-lan-close')?.addEventListener('click', () => {
  lan.stopDiscovery();
  hideModal('modal-lan');
});

document.getElementById('lan-tab-host')?.addEventListener('click', () => {
  document.getElementById('lan-tab-host')?.classList.add('active');
  document.getElementById('lan-tab-join')?.classList.remove('active');
  lanViewHostEl?.classList.remove('hidden');
  lanViewJoinEl?.classList.add('hidden');
  lan.stopDiscovery();
  setLanStatus('');
});

document.getElementById('lan-tab-join')?.addEventListener('click', () => {
  document.getElementById('lan-tab-join')?.classList.add('active');
  document.getElementById('lan-tab-host')?.classList.remove('active');
  lanViewJoinEl?.classList.remove('hidden');
  lanViewHostEl?.classList.add('hidden');
  if (lan.isAvailable()) {
    lan.startDiscovery();
    setLanStatus('Ищем комнаты по Wi-Fi / точке доступа…');
  }
  renderLanRooms();
});

document.querySelectorAll('.lan-mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    lanState.modeId = btn.dataset.lanMode;
    document.querySelectorAll('.lan-mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.lanMode === lanState.modeId);
    });
    renderLanMapRow();
  });
});

document.getElementById('btn-lan-create')?.addEventListener('click', createLanHost);
document.getElementById('btn-lan-connect')?.addEventListener('click', () => {
  connectLanHost(document.getElementById('lan-ip-input')?.value);
});
document.getElementById('btn-lan-rescan')?.addEventListener('click', () => {
  lanState.rooms.clear();
  renderLanRooms();
  lan.startDiscovery();
});
document.getElementById('btn-lan-swap-team')?.addEventListener('click', () => {
  if (lanState.role === 'host') {
    const me = lanState.roster.find((p) => p.id === 'host');
    if (me) me.team = me.team === 'ct' ? 't' : 'ct';
    broadcastLobbyState();
  } else if (lanState.role === 'client') {
    lan.sendToHost({ t: 'swapTeam' });
  }
});
document.getElementById('btn-lan-leave')?.addEventListener('click', leaveLanRoom);
document.getElementById('btn-lan-start')?.addEventListener('click', startLanMatchHost);

setInterval(() => {
  if (!lanViewJoinEl?.classList.contains('hidden')) renderLanRooms();
}, 2000);

document.getElementById('rotate-dismiss')?.addEventListener('click', () => {
  document.getElementById('rotate-hint')?.classList.add('dismissed');
});

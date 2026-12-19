import { getSkinDef, getEquippedSkin, setEquippedSkin } from './skins.js';

const ECONOMY_KEY = 'lowstrike_economy_v1';
const START_COINS = 250;

export const RARITY_PRICES = {
  common: 0,
  epic: 150,
  mythic: 400,
  legendary: 900
};

export function getSkinPrice(weaponId, skinId) {
  const skin = getSkinDef(weaponId, skinId);
  if (!skin || skin.id === 'default' || skin.rarity === 'common') return 0;
  let price = RARITY_PRICES[skin.rarity] ?? 150;
  if (weaponId === 'knife' && skin.rarity === 'legendary') price = 1500;
  else if (weaponId === 'knife' && skin.rarity === 'mythic') price = 650;
  else if (weaponId === 'knife' && skin.rarity === 'epic') price = 300;
  return price;
}

export function getSellPrice(weaponId, skinId) {
  const buy = getSkinPrice(weaponId, skinId);
  return buy > 0 ? Math.max(10, Math.round(buy * 0.65)) : 0;
}

export function loadEconomy() {
  try {
    const raw = localStorage.getItem(ECONOMY_KEY);
    if (!raw) return { coins: START_COINS, owned: {} };
    const parsed = JSON.parse(raw);
    return {
      coins: typeof parsed?.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : START_COINS,
      owned: parsed?.owned && typeof parsed.owned === 'object' ? parsed.owned : {}
    };
  } catch {
    return { coins: START_COINS, owned: {} };
  }
}

export function saveEconomy(state) {
  try {
    localStorage.setItem(ECONOMY_KEY, JSON.stringify({
      coins: Math.max(0, Math.floor(state?.coins || 0)),
      owned: state?.owned && typeof state.owned === 'object' ? state.owned : {}
    }));
  } catch {}
}

export function getCoins() {
  return loadEconomy().coins;
}

export function addCoins(amount) {
  const st = loadEconomy();
  const delta = Math.floor(amount || 0);
  st.coins = Math.max(0, st.coins + delta);
  saveEconomy(st);
  return st.coins;
}

export function ownsSkin(weaponId, skinId) {
  if (!skinId || skinId === 'default') return true;
  const skin = getSkinDef(weaponId, skinId);
  if (skin.rarity === 'common') return true;
  const st = loadEconomy();
  const list = st.owned[weaponId];
  return Array.isArray(list) && list.includes(skin.id);
}

export function listOwnedNonDefault() {
  const st = loadEconomy();
  const items = [];
  for (const [weaponId, list] of Object.entries(st.owned)) {
    if (!Array.isArray(list)) continue;
    for (const skinId of list) {
      if (skinId && skinId !== 'default') {
        items.push({ weaponId, skinId });
      }
    }
  }
  return items;
}

export function buySkin(weaponId, skinId) {
  const skin = getSkinDef(weaponId, skinId);
  if (!skin || skin.id === 'default') return { ok: false, reason: 'Базовый скин уже открыт' };
  if (ownsSkin(weaponId, skin.id)) return { ok: false, reason: 'Уже в инвентаре' };
  const price = getSkinPrice(weaponId, skin.id);
  const st = loadEconomy();
  if (st.coins < price) return { ok: false, reason: 'Недостаточно монет' };

  st.coins -= price;
  if (!Array.isArray(st.owned[weaponId])) st.owned[weaponId] = [];
  if (!st.owned[weaponId].includes(skin.id)) st.owned[weaponId].push(skin.id);
  saveEconomy(st);
  setEquippedSkin(weaponId, skin.id);
  return { ok: true, coins: st.coins, price };
}

export function sellSkin(weaponId, skinId) {
  const skin = getSkinDef(weaponId, skinId);
  if (!skin || skin.id === 'default') return { ok: false, reason: 'Нельзя продать базовый скин' };
  if (!ownsSkin(weaponId, skin.id)) return { ok: false, reason: 'Скина нет в инвентаре' };
  const payout = getSellPrice(weaponId, skin.id);
  const st = loadEconomy();
  st.owned[weaponId] = (st.owned[weaponId] || []).filter((id) => id !== skin.id);
  st.coins += payout;
  saveEconomy(st);
  if (getEquippedSkin(weaponId) === skin.id) {
    setEquippedSkin(weaponId, 'default');
  }
  return { ok: true, coins: st.coins, payout };
}

export function computeMatchCoinReward({ won, isRanked, kills = 0 }) {
  const base = won ? (isRanked ? 180 : 120) : (isRanked ? 60 : 40);
  const killBonus = Math.max(0, Math.floor(kills)) * 15;
  return base + killBonus;
}

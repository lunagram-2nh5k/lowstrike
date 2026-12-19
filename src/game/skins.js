const SKINS_STORAGE_KEY = 'lowstrike_skins_v1';

export const RARITIES = {
  common: { id: 'common', label: 'Обычный', color: '#b6c0cf' },
  epic: { id: 'epic', label: 'Эпический', color: '#b388ff' },
  mythic: { id: 'mythic', label: 'Мифический', color: '#f472b6' },
  legendary: { id: 'legendary', label: 'Легендарный', color: '#ffb340' }
};

export const WEAPON_SKINS = {
  ak47: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#23262d 50%,#7c4924 50%)', colors: {} },
    { id: 'slate', name: 'Графит', rarity: 'epic', swatch: 'linear-gradient(135deg,#1d222b 50%,#3c4452 50%)', colors: { wood: 0x2f3642, metalDark: 0x1a1e26, metalMid: 0x434c5c } },
    { id: 'sand', name: 'Пустыня', rarity: 'mythic', swatch: 'linear-gradient(135deg,#9b8565 50%,#54493a 50%)', colors: { wood: 0xa28c68, metalDark: 0x463f35, metalMid: 0x70634e } },
    { id: 'amber', name: 'Янтарь', rarity: 'legendary', particleColor: 0xffb340, swatch: 'linear-gradient(135deg,#b06d2a 50%,#252830 50%)', colors: { wood: 0xa86428, metalDark: 0x20232b, metalMid: 0x7c5b3e, bladeSpine: 0xc29356 } }
  ],
  m4a1: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#23262d 55%,#3a404c 45%)', colors: {} },
    { id: 'arctic', name: 'Арктика', rarity: 'epic', swatch: 'linear-gradient(135deg,#cfd6de 50%,#363e4a 50%)', colors: { metalDark: 0x3b4452, metalMid: 0xc5cdd6, polymer: 0x8b95a3 } },
    { id: 'forest', name: 'Лесной', rarity: 'mythic', swatch: 'linear-gradient(135deg,#4f5e42 50%,#2f342d 50%)', colors: { metalDark: 0x2a3028, metalMid: 0x526143, polymer: 0x3d4736 } },
    { id: 'cobalt', name: 'Кобальт', rarity: 'legendary', particleColor: 0x62a8ff, swatch: 'linear-gradient(135deg,#2d5285 50%,#1f2530 50%)', colors: { metalDark: 0x1d2430, metalMid: 0x355b8f, polymer: 0x27354a } }
  ],
  mp5: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#23262d 55%,#1f2329 45%)', colors: {} },
    { id: 'carbon', name: 'Карбон', rarity: 'epic', swatch: 'linear-gradient(135deg,#2f3540 50%,#7f8896 50%)', colors: { metalDark: 0x1c2026, metalMid: 0x7b8594, polymer: 0x2a303a } },
    { id: 'tactical', name: 'Тактика', rarity: 'mythic', swatch: 'linear-gradient(135deg,#87785c 50%,#2b2e33 50%)', colors: { metalDark: 0x282b30, metalMid: 0x87785c, polymer: 0x574f40 } },
    { id: 'rust', name: 'Окись', rarity: 'legendary', particleColor: 0xff8a4c, swatch: 'linear-gradient(135deg,#8f4c35 50%,#26272b 50%)', colors: { metalDark: 0x262528, metalMid: 0x8f4c35, polymer: 0x4f3229 } }
  ],
  awp: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#4c5d3a 60%,#23262d 40%)', colors: {} },
    { id: 'graphite', name: 'Графит', rarity: 'epic', swatch: 'linear-gradient(135deg,#242830 50%,#5a6372 50%)', colors: { olive: 0x252a33, metalDark: 0x171a20, metalMid: 0x586273 } },
    { id: 'desert', name: 'Дюна', rarity: 'mythic', swatch: 'linear-gradient(135deg,#a38f6d 55%,#3b362d 45%)', colors: { olive: 0xa38f6d, metalDark: 0x302c26, metalMid: 0x7a684d } },
    { id: 'crimson', name: 'Бордо', rarity: 'legendary', particleColor: 0xff5a6e, swatch: 'linear-gradient(135deg,#7a262e 55%,#202329 45%)', colors: { olive: 0x75262e, metalDark: 0x1d2026, metalMid: 0x4b515e, bladeSpine: 0x998e7c } }
  ],
  deagle: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#9aa3b0 55%,#23262d 45%)', colors: {} },
    { id: 'obsidian', name: 'Обсидиан', rarity: 'epic', swatch: 'linear-gradient(135deg,#1d2026 60%,#a88a52 40%)', colors: { deagleSlide: 0x1f232b, metalDark: 0x14171c, polymer: 0x2b2824, deagleMetal: 0.72, deagleRough: 0.28 } },
    { id: 'frost', name: 'Иней', rarity: 'mythic', swatch: 'linear-gradient(135deg,#cfd7e3 55%,#4e6178 45%)', colors: { deagleSlide: 0xd0d9e6, metalDark: 0x415266, polymer: 0x2f3a47, deagleMetal: 0.86, deagleRough: 0.2 } },
    { id: 'bronze', name: 'Бронза', rarity: 'legendary', particleColor: 0xffc864, swatch: 'linear-gradient(135deg,#96724c 55%,#26282e 45%)', colors: { deagleSlide: 0x9e784e, metalDark: 0x24262c, polymer: 0x2e2a26, deagleMetal: 0.84, deagleRough: 0.26 } }
  ],
  usp: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#4b5361 55%,#1f2329 45%)', colors: {} },
    { id: 'stealth', name: 'Стелс', rarity: 'epic', swatch: 'linear-gradient(135deg,#20242c 60%,#3c424f 40%)', colors: { uspSlide: 0x22262e, metalDark: 0x15181e, polymer: 0x1b1e24 } },
    { id: 'navy', name: 'Морской', rarity: 'mythic', swatch: 'linear-gradient(135deg,#334e70 55%,#1e242e 45%)', colors: { uspSlide: 0x365275, metalDark: 0x1e2530, polymer: 0x222a36 } },
    { id: 'sand', name: 'Песок', rarity: 'legendary', particleColor: 0xf2cf7e, swatch: 'linear-gradient(135deg,#9c8c72 55%,#2d2a25 45%)', colors: { uspSlide: 0x9c8c72, metalDark: 0x2e2b26, polymer: 0x453e35 } }
  ],
  glock: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#23262d 55%,#1f2329 45%)', colors: {} },
    { id: 'steel', name: 'Сталь', rarity: 'epic', swatch: 'linear-gradient(135deg,#99a3b0 55%,#242830 45%)', colors: { metalDark: 0x99a3b0, polymer: 0x22262e } },
    { id: 'olive', name: 'Олива', rarity: 'mythic', swatch: 'linear-gradient(135deg,#4f5e42 55%,#262b24 45%)', colors: { metalDark: 0x4c5c3e, polymer: 0x292f26 } },
    { id: 'copper', name: 'Медь', rarity: 'legendary', particleColor: 0xf09b5e, swatch: 'linear-gradient(135deg,#9e6340 55%,#262220 45%)', colors: { metalDark: 0x9e6340, polymer: 0x2a2422 } }
  ],
  knife: [
    { id: 'default', name: 'Стандарт', rarity: 'common', swatch: 'linear-gradient(135deg,#bcc4cf 55%,#525b68 45%)', colors: {} },
    { id: 'damascus', name: 'Дамаск', rarity: 'epic', swatch: 'linear-gradient(135deg,#d8dfe8 40%,#8893a3 70%,#cfd6e0 100%)', colors: { bladeSteel: 0xd0d7e2, bladeEdge: 0xf1f5fa, bladeSpine: 0x7e8896, bladeRough: 0.16, bladeMetal: 0.96 } },
    { id: 'crimson', name: 'Бордо', rarity: 'mythic', swatch: 'linear-gradient(135deg,#8c212b 55%,#2a1418 45%)', colors: { bladeSteel: 0x7d1f28, bladeEdge: 0xb33b46, bladeSpine: 0x3b151a, bladeRough: 0.24, bladeMetal: 0.78, collar: 0x422226 } },
    { id: 'sapphire', name: 'Сапфир', rarity: 'legendary', particleColor: 0x6ba8ff, swatch: 'linear-gradient(135deg,#1e4d94 45%,#4b82d4 100%)', colors: { bladeSteel: 0x204d91, bladeEdge: 0x5c91de, bladeSpine: 0x162f59, bladeRough: 0.18, bladeMetal: 0.92, collar: 0x364761 } },
    { id: 'emerald', name: 'Изумруд', rarity: 'legendary', particleColor: 0x4ce0a2, swatch: 'linear-gradient(135deg,#1c6b4d 45%,#48ab82 100%)', colors: { bladeSteel: 0x1f6e50, bladeEdge: 0x54b58b, bladeSpine: 0x144231, bladeRough: 0.18, bladeMetal: 0.92, collar: 0x304a3f } },
    { id: 'fade', name: 'Градиент', rarity: 'legendary', particleColor: 0xffc45c, swatch: 'linear-gradient(135deg,#c99f3c 0%,#a8556f 55%,#4f5f91 100%)', colors: { bladeSteel: 0xa65a6e, bladeEdge: 0xd4a648, bladeSpine: 0x4e5c8a, tipColor: 0x5869a3, bladeRough: 0.16, bladeMetal: 0.95, collar: 0xb59555 } }
  ]
};

export function getSkinsForWeapon(weaponId) {
  return WEAPON_SKINS[weaponId] || [];
}

export function getSkinDef(weaponId, skinId = 'default') {
  const list = WEAPON_SKINS[weaponId];
  if (!list || !list.length) return { id: 'default', name: 'Стандарт', rarity: 'common', colors: {} };
  return list.find((s) => s.id === skinId) || list[0];
}

export function getRarityDef(rarityId) {
  return RARITIES[rarityId] || RARITIES.common;
}

export function loadEquippedSkins() {
  try {
    const raw = localStorage.getItem(SKINS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveEquippedSkins(map) {
  try {
    localStorage.setItem(SKINS_STORAGE_KEY, JSON.stringify(map || {}));
  } catch {}
}

export function getEquippedSkin(weaponId) {
  const all = loadEquippedSkins();
  const sid = all[weaponId];
  return getSkinDef(weaponId, sid).id;
}

export function setEquippedSkin(weaponId, skinId) {
  const all = loadEquippedSkins();
  all[weaponId] = getSkinDef(weaponId, skinId).id;
  saveEquippedSkins(all);
  return all[weaponId];
}

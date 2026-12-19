// Ranked Elo System for LowStrike (per mode: competitive 5v5, wingman 2v2, duel 1v1)

const RANK_STORAGE_KEY = 'lowstrike_ranked_v1';

export const RANK_TIERS = [
  { min: 2000, max: Infinity, name: 'Legend',      short: 'LEG', color: '#ffcf33', glow: 'rgba(255,207,51,0.55)', icon: '👑' },
  { min: 1900, max: 1999,     name: 'Semi-Legend', short: 'SLG', color: '#ff8a3d', glow: 'rgba(255,138,61,0.50)', icon: '🔥' },
  { min: 1800, max: 1899,     name: 'Elite',       short: 'ELT', color: '#ff5277', glow: 'rgba(255,82,119,0.48)', icon: '💎' },
  { min: 1700, max: 1799,     name: 'Master',      short: 'MST', color: '#c06cff', glow: 'rgba(192,108,255,0.48)', icon: '⚔️' },
  { min: 1600, max: 1699,     name: 'Champion',    short: 'CMP', color: '#5c9eff', glow: 'rgba(92,158,255,0.45)', icon: '🏆' },
  { min: 1500, max: 1599,     name: 'Phoenix',     short: 'PHX', color: '#ff6f33', glow: 'rgba(255,111,51,0.45)', icon: '🦅' },

  { min: 1300, max: 1499,     name: 'Gold 4',      short: 'G4',  color: '#f5c542', glow: 'rgba(245,197,66,0.38)', icon: '✦' },
  { min: 1200, max: 1299,     name: 'Gold 3',      short: 'G3',  color: '#f2bc38', glow: 'rgba(242,188,56,0.35)', icon: '✦' },
  { min: 1100, max: 1199,     name: 'Gold 2',      short: 'G2',  color: '#e8b02e', glow: 'rgba(232,176,46,0.32)', icon: '✦' },
  { min: 1000, max: 1099,     name: 'Gold 1',      short: 'G1',  color: '#dca325', glow: 'rgba(220,163,37,0.30)', icon: '✦' },

  { min: 800,  max: 999,      name: 'Silver 4',    short: 'S4',  color: '#d8e1eb', glow: 'rgba(216,225,235,0.32)', icon: '◈' },
  { min: 700,  max: 799,      name: 'Silver 3',    short: 'S3',  color: '#c5d1de', glow: 'rgba(197,209,222,0.28)', icon: '◈' },
  { min: 600,  max: 699,      name: 'Silver 2',    short: 'S2',  color: '#b2c0cf', glow: 'rgba(178,192,207,0.25)', icon: '◈' },
  { min: 500,  max: 599,      name: 'Silver 1',    short: 'S1',  color: '#9eafc2', glow: 'rgba(158,175,194,0.24)', icon: '◈' },

  { min: 400,  max: 499,      name: 'Bronze 4',    short: 'B4',  color: '#d99862', glow: 'rgba(217,152,98,0.30)', icon: '●' },
  { min: 300,  max: 399,      name: 'Bronze 3',    short: 'B3',  color: '#c98651', glow: 'rgba(201,134,81,0.26)', icon: '●' },
  { min: 200,  max: 299,      name: 'Bronze 2',    short: 'B2',  color: '#b57442', glow: 'rgba(181,116,66,0.24)', icon: '●' },
  { min: 100,  max: 199,      name: 'Bronze 1',    short: 'B1',  color: '#9f6336', glow: 'rgba(159,99,54,0.22)', icon: '●' }
];

export const DEFAULT_RANKED = {
  competitive: { elo: 100, wins: 0, losses: 0 },
  wingman:     { elo: 100, wins: 0, losses: 0 },
  duel:        { elo: 100, wins: 0, losses: 0 }
};

export function clampElo(elo) {
  return Math.max(100, Math.round(elo));
}

export function getRankFromElo(elo) {
  const e = clampElo(elo);
  const tier = RANK_TIERS.find((t) => e >= t.min) || RANK_TIERS[RANK_TIERS.length - 1];
  const isMax = tier.max === Infinity;
  const span = isMax ? 100 : tier.max - tier.min + 1;
  const progress = isMax ? 100 : Math.min(100, Math.max(0, Math.round(((e - tier.min) / span) * 100)));
  const nextElo = isMax ? null : tier.max + 1;
  return { ...tier, elo: e, progress, nextElo };
}

export function loadRankedData() {
  try {
    const raw = localStorage.getItem(RANK_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_RANKED);
    const parsed = JSON.parse(raw);
    const out = structuredClone(DEFAULT_RANKED);
    for (const key of ['competitive', 'wingman', 'duel']) {
      if (parsed[key] && typeof parsed[key].elo === 'number') {
        out[key] = {
          elo: clampElo(parsed[key].elo),
          wins: parsed[key].wins || 0,
          losses: parsed[key].losses || 0
        };
      }
    }
    return out;
  } catch {
    return {
      competitive: { elo: 100, wins: 0, losses: 0 },
      wingman: { elo: 100, wins: 0, losses: 0 },
      duel: { elo: 100, wins: 0, losses: 0 }
    };
  }
}

export function saveRankedData(data) {
  try {
    localStorage.setItem(RANK_STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

export function computeEloDelta({ won, mode, kills = 0, deaths = 0, headshots = 0, enemyDiff = 'normal' }) {
  const modeBase = mode === 'competitive' ? 42 : mode === 'wingman' ? 34 : 26;
  const diffMult = enemyDiff === 'hard' ? 1.25 : enemyDiff === 'easy' ? 0.78 : 1.0;
  const perfBonus = Math.min(18, Math.max(-6, (kills - deaths) * 2 + headshots));

  if (won) {
    return Math.max(12, Math.round((modeBase + Math.max(0, perfBonus)) * diffMult));
  }
  const lossBase = mode === 'competitive' ? 24 : mode === 'wingman' ? 20 : 18;
  const softened = Math.max(10, Math.round((lossBase - Math.max(0, perfBonus * 0.45)) * (enemyDiff === 'easy' ? 1.15 : enemyDiff === 'hard' ? 0.85 : 1.0)));
  return -softened;
}

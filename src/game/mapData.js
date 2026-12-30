import * as THREE from 'three';
import {
  createSandstoneTexture,
  createGroundTexture,
  createThemedGroundTexture,
  createThemedWallTexture,
  createCrateTexture,
  createSiteDecalTexture,
  createBombZoneTexture,
  createSkyTexture
} from './textures.js';

function makePerimeter(minX, maxX, minZ, maxZ, h = 7.6) {
  const w = maxX - minX;
  const d = maxZ - minZ;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  return [
    { x: cx, y: h / 2, z: minZ - 1, w: w + 4, h, d: 2, kind: 'wall' },
    { x: cx, y: h / 2, z: maxZ + 1, w: w + 4, h, d: 2, kind: 'wall' },
    { x: minX - 1, y: h / 2, z: cz, w: 2, h, d: d + 4, kind: 'wall' },
    { x: maxX + 1, y: h / 2, z: cz, w: 2, h, d: d + 4, kind: 'wall' }
  ];
}

// =========================================================================
// 6 PLAYABLE MAPS: Competitive (A+B), Wingman (B+Mid), Duel (Small 1v1 Mid)
// =========================================================================

export const MAPS = {
  // 1) Dust 2 — Competitive 5v5 (Sites A & B)
  dust2_comp: {
    id: 'dust2_comp',
    name: 'Dust 2',
    short: 'Dust 2 (A & B)',
    mode: 'competitive',
    theme: 'dust',
    bounds: { minX: -32, maxX: 32, minZ: -26, maxZ: 26 },
    sites: [
      { id: 'A', center: { x: 18, z: -11 }, minX: 12.5, maxX: 23.5, minZ: -16.0, maxZ: -6.0 },
      { id: 'B', center: { x: -18, z: -11 }, minX: -23.5, maxX: -12.5, minZ: -16.0, maxZ: -6.0 }
    ],
    spawns: {
      t: [
        { x: -4.4, z: 22.0, yaw: Math.PI },
        { x: -2.2, z: 22.6, yaw: Math.PI },
        { x: 0.0, z: 22.8, yaw: Math.PI },
        { x: 2.2, z: 22.6, yaw: Math.PI },
        { x: 4.4, z: 22.0, yaw: Math.PI }
      ],
      ct: [
        { x: -4.4, z: -22.0, yaw: 0 },
        { x: -2.2, z: -22.6, yaw: 0 },
        { x: 0.0, z: -22.8, yaw: 0 },
        { x: 2.2, z: -22.6, yaw: 0 },
        { x: 4.4, z: -22.0, yaw: 0 }
      ]
    },
    boxes: [
      ...makePerimeter(-32, 32, -26, 26),

      // Lane dividers separating B Tunnels (west), Mid (center), Long A (east)
      { x: -10, y: 2.9, z: 10, w: 2.2, h: 5.8, d: 18, kind: 'wall' },
      { x: 10, y: 2.9, z: 10, w: 2.2, h: 5.8, d: 18, kind: 'wall' },

      // CT mid archway divider (leaves wide Mid & side flanks)
      { x: -10, y: 2.9, z: -12, w: 2.2, h: 5.8, d: 10, kind: 'wall' },
      { x: 10, y: 2.9, z: -12, w: 2.2, h: 5.8, d: 10, kind: 'wall' },

      // Classic overhead arches above B-to-CT and A-to-CT approaches
      { x: 0, y: 5.8, z: -15, w: 18, h: 1.8, d: 2.4, kind: 'wall' },
      { x: 22, y: 5.8, z: -1, w: 19, h: 1.8, d: 2.4, kind: 'wall' },
      { x: -22, y: 5.8, z: -1, w: 19, h: 1.8, d: 2.4, kind: 'wall' },

      // Site A cover crates
      { x: 18.0, y: 0.9, z: -10.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 19.9, y: 0.9, z: -10.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 18.95, y: 2.45, z: -10.5, w: 1.3, h: 1.3, d: 1.3, kind: 'crate' },
      { x: 26.2, y: 0.85, z: -13.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },

      // Site B cover crates
      { x: -18.0, y: 0.9, z: -10.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -19.9, y: 0.9, z: -10.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -18.95, y: 2.45, z: -10.5, w: 1.3, h: 1.3, d: 1.3, kind: 'crate' },
      { x: -26.2, y: 0.85, z: -13.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },

      // Mid spawn-screen wall (prevents early mid spawn-peek!)
      { x: 0, y: 1.9, z: 3.5, w: 6.2, h: 3.8, d: 1.8, kind: 'wall' },
      { x: -3.6, y: 0.85, z: -4.2, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
      { x: 3.6, y: 0.85, z: -4.2, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },

      // Long A & B Tunnels cover
      { x: 22.0, y: 0.85, z: 9.0, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
      { x: -22.0, y: 0.85, z: 9.0, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },

      // Low pillars at tunnel mouths
      { x: 14.2, y: 1.0, z: -1.0, w: 1.5, h: 2.0, d: 1.5, kind: 'trim' },
      { x: -14.2, y: 1.0, z: -1.0, w: 1.5, h: 2.0, d: 1.5, kind: 'trim' }
    ],
    skyline: [
      { x: -24, y: 8.5, z: -34, w: 14, h: 17, d: 10 },
      { x: 0, y: 9.2, z: -36, w: 16, h: 18.4, d: 10 },
      { x: 24, y: 8.0, z: -34, w: 14, h: 16, d: 10 },
      { x: 39, y: 7.5, z: -8, w: 10, h: 15, d: 20 },
      { x: -39, y: 7.5, z: -8, w: 10, h: 15, d: 20 },
      { x: 0, y: 7.0, z: 34, w: 26, h: 14, d: 10 }
    ],
    palms: [
      { x: -29.0, z: -22.5, s: 1.25, ry: 0.4 },
      { x: 29.0, z: -22.5, s: 1.2, ry: 2.0 },
      { x: 29.0, z: 18.0, s: 1.05, ry: -1.0 },
      { x: -29.0, z: 18.0, s: 1.05, ry: 1.0 }
    ],
    decals: [
      { letter: 'A', dir: 'right', x: 10.0, y: 3.4, z: 19.12, rotY: 0, size: 3.0 },
      { letter: 'B', dir: 'left', x: -10.0, y: 3.4, z: 19.12, rotY: 0, size: 3.0 },
      { letter: 'A', dir: 'left', x: 22.0, y: 5.7, z: 0.25, rotY: 0, size: 2.9 },
      { letter: 'B', dir: 'right', x: -22.0, y: 5.7, z: 0.25, rotY: 0, size: 2.9 }
    ],
    waypoints: [
      { id: 't_spawn', x: 0, z: 21.5, links: ['t_mid', 't_long', 't_tun'] },
      { id: 't_mid', x: 0, z: 12.0, links: ['t_spawn', 'mid_l', 'mid_r'] },
      { id: 'mid_l', x: -5.2, z: 3.5, links: ['t_mid', 'mid_n_l'] },
      { id: 'mid_r', x: 5.2, z: 3.5, links: ['t_mid', 'mid_n_r'] },
      { id: 'mid_n_l', x: -5.6, z: -2.0, links: ['mid_l', 'mid_c_l', 'site_b_s'] },
      { id: 'mid_n_r', x: 5.6, z: -2.0, links: ['mid_r', 'mid_c_r', 'site_a_s'] },
      { id: 'mid_c_l', x: -6.4, z: -6.8, links: ['mid_n_l', 'ct_mid'] },
      { id: 'mid_c_r', x: 6.4, z: -6.8, links: ['mid_n_r', 'ct_mid'] },
      { id: 'ct_mid', x: 0, z: -12.0, links: ['mid_c_l', 'mid_c_r', 'ct_spawn'] },
      { id: 'ct_spawn', x: 0, z: -21.5, links: ['ct_mid', 'ct_to_a', 'ct_to_b'] },
      { id: 'ct_to_a', x: 18, z: -21.0, links: ['ct_spawn', 'site_a_n'] },
      { id: 'ct_to_b', x: -18, z: -21.0, links: ['ct_spawn', 'site_b_n'] },

      { id: 't_long', x: 17.5, z: 19.5, links: ['t_spawn', 'long_m'] },
      { id: 'long_m', x: 17.5, z: 9.0, links: ['t_long', 'long_exit'] },
      { id: 'long_exit', x: 20.5, z: -1.5, links: ['long_m', 'site_a_s'] },
      { id: 'site_a_s', x: 18.0, z: -5.8, links: ['mid_n_r', 'long_exit', 'site_a_w', 'site_a_se'] },
      { id: 'site_a_se', x: 23.2, z: -7.0, links: ['site_a_s', 'site_a_e'] },
      { id: 'site_a_w', x: 14.0, z: -11.5, links: ['site_a_s', 'site_a_n'] },
      { id: 'site_a_e', x: 23.2, z: -11.5, links: ['site_a_se', 'site_a_n'] },
      { id: 'site_a_n', x: 18.0, z: -15.5, links: ['ct_to_a', 'site_a_w', 'site_a_e'] },

      { id: 't_tun', x: -17.5, z: 19.5, links: ['t_spawn', 'tun_m'] },
      { id: 'tun_m', x: -17.5, z: 9.0, links: ['t_tun', 'tun_exit'] },
      { id: 'tun_exit', x: -20.5, z: -1.5, links: ['tun_m', 'site_b_s'] },
      { id: 'site_b_s', x: -18.0, z: -5.8, links: ['mid_n_l', 'tun_exit', 'site_b_e', 'site_b_sw'] },
      { id: 'site_b_sw', x: -23.2, z: -7.0, links: ['site_b_s', 'site_b_w'] },
      { id: 'site_b_e', x: -14.0, z: -11.5, links: ['site_b_s', 'site_b_n'] },
      { id: 'site_b_w', x: -23.2, z: -11.5, links: ['site_b_sw', 'site_b_n'] },
      { id: 'site_b_n', x: -18.0, z: -15.5, links: ['ct_to_b', 'site_b_e', 'site_b_w'] }
    ],
    zoneFn: (x, z) => {
      if (z >= 18) return 'БАЗА T';
      if (z <= -18.5) return 'БАЗА CT';
      if (x >= 12 && z >= -16 && z <= -5.5) return 'ТОЧКА A';
      if (x <= -12 && z >= -16 && z <= -5.5) return 'ТОЧКА B';
      if (x >= 10) return 'ДЛИНА A';
      if (x <= -10) return 'ТЁМКА B';
      return 'ЦЕНТР (MID)';
    }
  },

  // 2) Mirage — Competitive 5v5 (Sites A & B, warm terracotta theme)
  mirage_comp: {
    id: 'mirage_comp',
    name: 'Mirage',
    short: 'Mirage (A & B)',
    mode: 'competitive',
    theme: 'mirage',
    bounds: { minX: -32, maxX: 32, minZ: -26, maxZ: 26 },
    sites: [
      { id: 'A', center: { x: 18, z: -10 }, minX: 12.5, maxX: 23.5, minZ: -15.0, maxZ: -5.0 },
      { id: 'B', center: { x: -18, z: -10 }, minX: -23.5, maxX: -12.5, minZ: -15.0, maxZ: -5.0 }
    ],
    spawns: {
      t: [
        { x: -4.4, z: 22.0, yaw: Math.PI },
        { x: -2.2, z: 22.6, yaw: Math.PI },
        { x: 0.0, z: 22.8, yaw: Math.PI },
        { x: 2.2, z: 22.6, yaw: Math.PI },
        { x: 4.4, z: 22.0, yaw: Math.PI }
      ],
      ct: [
        { x: -4.4, z: -22.0, yaw: 0 },
        { x: -2.2, z: -22.6, yaw: 0 },
        { x: 0.0, z: -22.8, yaw: 0 },
        { x: 2.2, z: -22.6, yaw: 0 },
        { x: 4.4, z: -22.0, yaw: 0 }
      ]
    },
    boxes: [
      ...makePerimeter(-32, 32, -26, 26),

      // Palace / A Ramp wall (east) & Apartments wall (west)
      { x: 11.5, y: 2.9, z: 8, w: 2.2, h: 5.8, d: 15, kind: 'wall' },
      { x: -11.5, y: 2.9, z: 8, w: 2.2, h: 5.8, d: 15, kind: 'wall' },

      // Connector pillars framing Mirage Mid Window
      { x: -7.5, y: 2.8, z: -11.5, w: 6.5, h: 5.6, d: 2.4, kind: 'wall' },
      { x: 7.5, y: 2.8, z: -11.5, w: 6.5, h: 5.6, d: 2.4, kind: 'wall' },

      // Decorative Mirage Market/Palace beams
      { x: 0, y: 5.9, z: -11.5, w: 12, h: 1.8, d: 2.6, kind: 'wall' },
      { x: 23.0, y: 5.9, z: 2.0, w: 18, h: 1.8, d: 2.4, kind: 'wall' },
      { x: -23.0, y: 5.9, z: 2.0, w: 18, h: 1.8, d: 2.4, kind: 'wall' },

      // Iconic Mirage Mid screen walls (blocks direct spawn-to-spawn peek!)
      { x: 0, y: 1.9, z: 11.5, w: 8.4, h: 3.8, d: 1.8, kind: 'wall' },
      { x: 0, y: 1.8, z: -1.5, w: 6.4, h: 3.6, d: 1.9, kind: 'wall' },

      // Site A Tetris / Triple Box
      { x: 18.0, y: 0.9, z: -10.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 19.9, y: 0.9, z: -10.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 18.0, y: 2.45, z: -10.0, w: 1.3, h: 1.3, d: 1.3, kind: 'crate' },
      { x: 25.5, y: 0.85, z: -12.0, w: 1.8, h: 1.7, d: 1.8, kind: 'crate' },

      // Site B Van / Default Boxes
      { x: -18.0, y: 0.9, z: -10.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -19.9, y: 0.9, z: -10.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -18.0, y: 2.45, z: -10.0, w: 1.3, h: 1.3, d: 1.3, kind: 'crate' },
      { x: -25.5, y: 0.85, z: -12.0, w: 1.8, h: 1.7, d: 1.8, kind: 'crate' },

      // Apartments / Ramp pillars
      { x: 21.0, y: 1.0, z: 10.5, w: 1.8, h: 2.0, d: 1.8, kind: 'trim' },
      { x: -21.0, y: 1.0, z: 10.5, w: 1.8, h: 2.0, d: 1.8, kind: 'trim' }
    ],
    skyline: [
      { x: -22, y: 9.0, z: -34, w: 16, h: 18, d: 10 },
      { x: 0, y: 10.2, z: -36, w: 14, h: 20.4, d: 10 },
      { x: 22, y: 8.6, z: -34, w: 16, h: 17.2, d: 10 },
      { x: 39, y: 8.2, z: -4, w: 10, h: 16.4, d: 24 },
      { x: -39, y: 8.2, z: -4, w: 10, h: 16.4, d: 24 },
      { x: 0, y: 7.4, z: 34, w: 28, h: 14.8, d: 10 }
    ],
    palms: [
      { x: -28.0, z: -22.0, s: 1.3, ry: 0.9 },
      { x: 28.0, z: -22.0, s: 1.25, ry: 2.3 },
      { x: 29.0, z: 19.0, s: 1.05, ry: -0.7 },
      { x: -29.0, z: 19.0, s: 1.05, ry: 0.6 }
    ],
    decals: [
      { letter: 'A', dir: 'right', x: 11.5, y: 3.4, z: 15.62, rotY: 0, size: 3.0 },
      { letter: 'B', dir: 'left', x: -11.5, y: 3.4, z: 15.62, rotY: 0, size: 3.0 },
      { letter: 'A', dir: 'left', x: 23.0, y: 5.8, z: 3.25, rotY: 0, size: 2.8 },
      { letter: 'B', dir: 'right', x: -23.0, y: 5.8, z: 3.25, rotY: 0, size: 2.8 }
    ],
    waypoints: [
      { id: 't_spawn', x: 0, z: 21.5, links: ['t_mid', 't_a', 't_b'] },
      { id: 't_mid', x: -5.5, z: 11.5, links: ['t_spawn', 'mid_l'] },
      { id: 'mid_l', x: -5.5, z: -1.5, links: ['t_mid', 'mid_w', 'site_b_e'] },
      { id: 'mid_w', x: 0, z: -6.5, links: ['mid_l', 'mid_r', 'ct_mid'] },
      { id: 'mid_r', x: 5.5, z: -1.5, links: ['mid_w', 'site_a_w'] },
      { id: 'ct_mid', x: 0, z: -17.0, links: ['mid_w', 'ct_spawn'] },
      { id: 'ct_spawn', x: 0, z: -21.5, links: ['ct_mid', 'ct_a', 'ct_b'] },
      { id: 'ct_a', x: 18.0, z: -20.5, links: ['ct_spawn', 'site_a_n'] },
      { id: 'ct_b', x: -18.0, z: -20.5, links: ['ct_spawn', 'site_b_n'] },

      { id: 't_a', x: 16.5, z: 18.5, links: ['t_spawn', 'a_ramp'] },
      { id: 'a_ramp', x: 16.5, z: 7.5, links: ['t_a', 'a_exit'] },
      { id: 'a_exit', x: 18.0, z: -4.5, links: ['a_ramp', 'site_a_w', 'site_a_e'] },
      { id: 'site_a_w', x: 14.0, z: -10.0, links: ['mid_r', 'a_exit', 'site_a_n'] },
      { id: 'site_a_e', x: 22.8, z: -10.0, links: ['a_exit', 'site_a_n'] },
      { id: 'site_a_n', x: 18.0, z: -15.5, links: ['ct_a', 'site_a_w', 'site_a_e'] },

      { id: 't_b', x: -16.5, z: 18.5, links: ['t_spawn', 'b_apps'] },
      { id: 'b_apps', x: -16.5, z: 7.5, links: ['t_b', 'b_exit'] },
      { id: 'b_exit', x: -18.0, z: -4.5, links: ['b_apps', 'site_b_e', 'site_b_w'] },
      { id: 'site_b_e', x: -14.0, z: -10.0, links: ['mid_l', 'b_exit', 'site_b_n'] },
      { id: 'site_b_w', x: -22.8, z: -10.0, links: ['b_exit', 'site_b_n'] },
      { id: 'site_b_n', x: -18.0, z: -15.5, links: ['ct_b', 'site_b_e', 'site_b_w'] }
    ],
    zoneFn: (x, z) => {
      if (z >= 18) return 'БАЗА T';
      if (z <= -18.5) return 'БАЗА CT';
      if (x >= 12 && z >= -15.5 && z <= -4.5) return 'ТОЧКА A';
      if (x <= -12 && z >= -15.5 && z <= -4.5) return 'ТОЧКА B';
      if (x >= 11) return 'РАМПА / ДВОРЕЦ';
      if (x <= -11) return 'АПАРТЫ (B)';
      return 'МИД / ОКНО';
    }
  },

  // 3) Dust 2 — Wingman 2v2 (Site B + Mid)
  dust2_wingman: {
    id: 'dust2_wingman',
    name: 'Dust 2 B',
    short: 'Dust 2 · B + Mid',
    mode: 'wingman',
    theme: 'dust',
    bounds: { minX: -24, maxX: 14, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'B', center: { x: -13, z: -8 }, minX: -18.5, maxX: -7.5, minZ: -13.0, maxZ: -3.0 }
    ],
    spawns: {
      t: [
        { x: -1.5, z: 16.5, yaw: Math.PI },
        { x: 2.0, z: 16.5, yaw: Math.PI }
      ],
      ct: [
        { x: -8.0, z: -16.8, yaw: 0 },
        { x: -4.0, z: -16.8, yaw: 0 }
      ]
    },
    boxes: [
      ...makePerimeter(-24, 14, -20, 20),

      // Central wall separating B Tunnels (west) from Mid (east)
      { x: -5.5, y: 2.9, z: 7.5, w: 2.2, h: 5.8, d: 13.5, kind: 'wall' },
      // B Archway lintel (walkable under)
      { x: -14.5, y: 5.8, z: 0.5, w: 17, h: 1.8, d: 2.4, kind: 'wall' },
      // Mid window pillar near CT side + T-side screen wall (zero spawn-to-spawn LOS!)
      { x: 3.2, y: 2.8, z: -9.5, w: 11.0, h: 5.6, d: 2.4, kind: 'wall' },
      { x: 0.5, y: 2.2, z: 2.5, w: 8.5, h: 4.4, d: 2.0, kind: 'wall' },

      // Site B Crates
      { x: -13.0, y: 0.9, z: -7.8, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -14.9, y: 0.9, z: -7.8, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -13.95, y: 2.45, z: -7.8, w: 1.3, h: 1.3, d: 1.3, kind: 'crate' },

      // Mid & Tunnels cover
      { x: 4.0, y: 0.9, z: 4.5, w: 1.9, h: 1.8, d: 1.9, kind: 'crate' },
      { x: -14.5, y: 0.85, z: 8.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
      { x: -2.0, y: 0.85, z: -11.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' }
    ],
    skyline: [
      { x: -16, y: 8.2, z: -28, w: 15, h: 16.4, d: 10 },
      { x: 6, y: 9.0, z: -28, w: 15, h: 18, d: 10 },
      { x: 22, y: 7.4, z: 0, w: 10, h: 14.8, d: 24 },
      { x: -32, y: 7.6, z: 0, w: 10, h: 15.2, d: 24 },
      { x: -4, y: 7.0, z: 28, w: 22, h: 14, d: 10 }
    ],
    palms: [
      { x: -21.5, z: -17.5, s: 1.2, ry: 0.5 },
      { x: 11.5, z: 16.0, s: 1.05, ry: 1.8 }
    ],
    decals: [
      { letter: 'B', dir: 'left', x: -14.5, y: 5.7, z: 1.75, rotY: 0, size: 2.9 },
      { letter: 'B', dir: 'left', x: -5.5, y: 3.3, z: 14.32, rotY: 0, size: 2.8 }
    ],
    waypoints: [
      { id: 't_spawn', x: 0, z: 16.0, links: ['mid_s', 'tun_s'] },
      { id: 'mid_s', x: 10.2, z: 10.0, links: ['t_spawn', 'mid_n'] },
      { id: 'mid_n', x: 10.2, z: -1.5, links: ['mid_s', 'site_b_e', 'mid_ct'] },
      { id: 'mid_ct', x: 10.2, z: -15.5, links: ['mid_n', 'ct_spawn'] },
      { id: 'ct_spawn', x: -6.0, z: -16.5, links: ['mid_ct', 'site_b_n'] },

      { id: 'tun_s', x: -14.5, z: 15.0, links: ['t_spawn', 'tun_m'] },
      { id: 'tun_m', x: -19.5, z: 8.5, links: ['tun_s', 'tun_exit'] },
      { id: 'tun_exit', x: -19.5, z: -1.5, links: ['tun_m', 'site_b_w'] },
      { id: 'site_b_w', x: -18.0, z: -8.0, links: ['tun_exit', 'site_b_n'] },
      { id: 'site_b_e', x: -8.5, z: -6.5, links: ['mid_n', 'site_b_n'] },
      { id: 'site_b_n', x: -13.0, z: -12.5, links: ['ct_spawn', 'site_b_w', 'site_b_e'] }
    ],
    zoneFn: (x, z) => {
      if (z >= 13.5) return 'БАЗА T';
      if (z <= -13.5) return 'БАЗА CT';
      if (x <= -7 && z >= -13.5 && z <= -2.5) return 'ТОЧКА B';
      if (x < -5.5) return 'ТЁМКА B';
      return 'МИД (MID)';
    }
  },

  // 4) Mirage — Wingman 2v2 (Site B + Mid, terracotta theme)
  mirage_wingman: {
    id: 'mirage_wingman',
    name: 'Mirage B',
    short: 'Mirage · B + Mid',
    mode: 'wingman',
    theme: 'mirage',
    bounds: { minX: -24, maxX: 14, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'B', center: { x: -13, z: -8 }, minX: -18.5, maxX: -7.5, minZ: -13.0, maxZ: -3.0 }
    ],
    spawns: {
      t: [
        { x: -1.5, z: 16.5, yaw: Math.PI },
        { x: 2.0, z: 16.5, yaw: Math.PI }
      ],
      ct: [
        { x: -8.0, z: -16.8, yaw: 0 },
        { x: -4.0, z: -16.8, yaw: 0 }
      ]
    },
    boxes: [
      ...makePerimeter(-24, 14, -20, 20),

      // Apartments/Market divider wall
      { x: -5.0, y: 2.9, z: 6.5, w: 2.2, h: 5.8, d: 14.0, kind: 'wall' },
      { x: -14.5, y: 5.9, z: -1.0, w: 17, h: 1.8, d: 2.4, kind: 'wall' },
      // Mid Market wall + T-side screen wall (zero spawn-to-spawn LOS!)
      { x: 3.2, y: 2.8, z: -9.0, w: 11.5, h: 5.6, d: 2.4, kind: 'wall' },
      { x: 0.5, y: 2.2, z: 2.5, w: 8.5, h: 4.4, d: 2.0, kind: 'wall' },

      // B Site Van/Bench Crates
      { x: -13.5, y: 0.9, z: -8.0, w: 2.0, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -13.5, y: 2.45, z: -8.0, w: 1.3, h: 1.2, d: 1.3, kind: 'crate' },
      { x: -19.5, y: 0.9, z: -10.0, w: 1.7, h: 1.8, d: 1.7, kind: 'crate' },

      // Mirage Mid Boxes
      { x: 4.0, y: 0.9, z: 5.0, w: 1.9, h: 1.8, d: 1.9, kind: 'crate' },
      { x: 4.0, y: 2.4, z: 5.0, w: 1.2, h: 1.2, d: 1.2, kind: 'crate' },
      { x: -15.0, y: 0.9, z: 8.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -1.5, y: 1.0, z: -11.0, w: 1.6, h: 2.0, d: 1.6, kind: 'trim' }
    ],
    skyline: [
      { x: -16, y: 9.0, z: -28, w: 16, h: 18, d: 10 },
      { x: 8, y: 9.6, z: -28, w: 14, h: 19.2, d: 10 },
      { x: 22, y: 8.2, z: 0, w: 10, h: 16.4, d: 24 },
      { x: -32, y: 8.0, z: 0, w: 10, h: 16, d: 24 },
      { x: -4, y: 7.4, z: 28, w: 22, h: 14.8, d: 10 }
    ],
    palms: [
      { x: -21.0, z: -17.0, s: 1.25, ry: 0.8 },
      { x: 11.5, z: -17.0, s: 1.15, ry: 2.2 }
    ],
    decals: [
      { letter: 'B', dir: 'left', x: -14.5, y: 5.8, z: 0.25, rotY: 0, size: 2.8 },
      { letter: 'B', dir: 'left', x: -5.0, y: 3.3, z: 13.62, rotY: 0, size: 2.8 }
    ],
    waypoints: [
      { id: 't_spawn', x: 0, z: 16.0, links: ['mid_s', 'app_s'] },
      { id: 'mid_s', x: 9.0, z: 10.0, links: ['t_spawn', 'mid_n'] },
      { id: 'mid_n', x: 9.5, z: -1.5, links: ['mid_s', 'site_b_e', 'mid_ct'] },
      { id: 'mid_ct', x: 10.0, z: -15.5, links: ['mid_n', 'ct_spawn'] },
      { id: 'ct_spawn', x: -6.0, z: -16.5, links: ['mid_ct', 'site_b_n'] },

      { id: 'app_s', x: -15.0, z: 15.0, links: ['t_spawn', 'app_m'] },
      { id: 'app_m', x: -20.0, z: 8.5, links: ['app_s', 'app_exit'] },
      { id: 'app_exit', x: -20.0, z: -1.5, links: ['app_m', 'site_b_w'] },
      { id: 'site_b_w', x: -18.0, z: -7.5, links: ['app_exit', 'site_b_n'] },
      { id: 'site_b_e', x: -8.5, z: -6.5, links: ['mid_n', 'site_b_n'] },
      { id: 'site_b_n', x: -13.0, z: -12.8, links: ['ct_spawn', 'site_b_w', 'site_b_e'] }
    ],
    zoneFn: (x, z) => {
      if (z >= 13.5) return 'БАЗА T';
      if (z <= -13.5) return 'МАРКЕТ / CT';
      if (x <= -7 && z >= -13.5 && z <= -2.5) return 'ТОЧКА B';
      if (x < -5) return 'АПАРТЫ (B)';
      return 'МИД / ОКНО';
    }
  },

  // 5) Duel 1v1 — Sandstone Mid (small mid-sized arena)
  duel_sand: {
    id: 'duel_sand',
    name: 'Sandstone Mid',
    short: 'Sandstone Mid (1×1)',
    mode: 'duel',
    theme: 'dust',
    bounds: { minX: -12, maxX: 12, minZ: -17, maxZ: 17 },
    sites: [],
    spawns: {
      t: [{ x: 0, z: 13.5, yaw: Math.PI }],
      ct: [{ x: 0, z: -13.5, yaw: 0 }]
    },
    boxes: [
      ...makePerimeter(-12, 12, -17, 17, 6.8),
      // Iconic symmetrical central arch + crates
      { x: 0, y: 5.2, z: 0, w: 12, h: 1.6, d: 2.2, kind: 'wall' },
      { x: -5.4, y: 2.2, z: 0, w: 1.6, h: 4.4, d: 2.0, kind: 'wall' },
      { x: 5.4, y: 2.2, z: 0, w: 1.6, h: 4.4, d: 2.0, kind: 'wall' },

      // Center sightline-blocking pillar (fair peeks left/right) + flanking duel boxes
      { x: 0, y: 1.5, z: 0, w: 4.6, h: 3.0, d: 2.0, kind: 'wall' },
      { x: -4.2, y: 0.85, z: 7.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
      { x: 4.2, y: 0.85, z: 7.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
      { x: -4.2, y: 0.85, z: -7.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
      { x: 4.2, y: 0.85, z: -7.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' }
    ],
    skyline: [
      { x: -14, y: 7.8, z: -24, w: 10, h: 15.6, d: 9 },
      { x: 10, y: 8.6, z: -24, w: 12, h: 17.2, d: 9 },
      { x: 19, y: 7.2, z: 0, w: 9, h: 14.4, d: 20 },
      { x: -19, y: 7.2, z: 0, w: 9, h: 14.4, d: 20 },
      { x: 0, y: 7.0, z: 24, w: 16, h: 14, d: 9 }
    ],
    palms: [
      { x: -10.0, z: -14.5, s: 1.1, ry: 0.4 },
      { x: 10.0, z: 14.5, s: 1.1, ry: 2.4 }
    ],
    decals: [],
    waypoints: [
      { id: 't_sp', x: 0, z: 13.0, links: ['t_l', 't_r'] },
      { id: 't_l', x: -8.5, z: 7.5, links: ['t_sp', 'm_l'] },
      { id: 't_r', x: 8.5, z: 7.5, links: ['t_sp', 'm_r'] },
      { id: 'm_l', x: -8.5, z: 0, links: ['t_l', 'c_l'] },
      { id: 'm_r', x: 8.5, z: 0, links: ['t_r', 'c_r'] },
      { id: 'c_l', x: -8.5, z: -7.5, links: ['m_l', 'ct_sp'] },
      { id: 'c_r', x: 8.5, z: -7.5, links: ['m_r', 'ct_sp'] },
      { id: 'ct_sp', x: 0, z: -13.0, links: ['c_l', 'c_r'] }
    ],
    zoneFn: () => 'ДУЭЛЬ · МИД'
  },

  // 6) Duel 1v1 — Mirage Alley (small mid-sized courtyard arena)
  duel_mirage: {
    id: 'duel_mirage',
    name: 'Mirage Alley',
    short: 'Mirage Alley (1×1)',
    mode: 'duel',
    theme: 'mirage',
    bounds: { minX: -12, maxX: 12, minZ: -17, maxZ: 17 },
    sites: [],
    spawns: {
      t: [{ x: 0, z: 13.5, yaw: Math.PI }],
      ct: [{ x: 0, z: -13.5, yaw: 0 }]
    },
    boxes: [
      ...makePerimeter(-12, 12, -17, 17, 6.8),
      // Courtyard central screen wall + symmetrical twin pillars (zero instant spawn peeking!)
      { x: 0, y: 1.8, z: 0, w: 4.8, h: 3.6, d: 1.8, kind: 'wall' },
      { x: -5.2, y: 2.0, z: 0, w: 1.8, h: 4.0, d: 1.8, kind: 'trim' },
      { x: 5.2, y: 2.0, z: 0, w: 1.8, h: 4.0, d: 1.8, kind: 'trim' },

      // Staggered aim boxes
      { x: -6.8, y: 0.9, z: 4.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 6.8, y: 0.9, z: -4.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 0, y: 0.8, z: 8.5, w: 2.2, h: 1.6, d: 1.4, kind: 'crate' },
      { x: 0, y: 0.8, z: -8.5, w: 2.2, h: 1.6, d: 1.4, kind: 'crate' }
    ],
    skyline: [
      { x: -13, y: 8.5, z: -24, w: 11, h: 17, d: 9 },
      { x: 11, y: 9.0, z: -24, w: 12, h: 18, d: 9 },
      { x: 19, y: 7.8, z: 0, w: 9, h: 15.6, d: 20 },
      { x: -19, y: 7.8, z: 0, w: 9, h: 15.6, d: 20 },
      { x: 0, y: 7.4, z: 24, w: 18, h: 14.8, d: 9 }
    ],
    palms: [
      { x: 10.0, z: -14.5, s: 1.2, ry: 0.9 },
      { x: -10.0, z: 14.5, s: 1.15, ry: -1.1 }
    ],
    decals: [],
    waypoints: [
      { id: 't_sp', x: 0, z: 13.0, links: ['t_l', 't_r'] },
      { id: 't_l', x: -7.5, z: 9.5, links: ['t_sp', 'm_l'] },
      { id: 't_r', x: 7.5, z: 9.5, links: ['t_sp', 'm_r'] },
      { id: 'm_l', x: -9.5, z: 0, links: ['t_l', 'c_l'] },
      { id: 'm_r', x: 9.5, z: 0, links: ['t_r', 'c_r'] },
      { id: 'c_l', x: -7.5, z: -9.5, links: ['m_l', 'ct_sp'] },
      { id: 'c_r', x: 7.5, z: -9.5, links: ['m_r', 'ct_sp'] },
      { id: 'ct_sp', x: 0, z: -13.0, links: ['c_l', 'c_r'] }
    ],
    zoneFn: () => 'ДУЭЛЬ · ДВОР'
  },

  // ══════════════════════════════════════════════════════════════════
  // WINGMAN 2×2 — 7 StandOff-inspired blueprints (dark-grey = barrier)
  // ══════════════════════════════════════════════════════════════════

  // 1) Sandstone (2×2): light upper/right playable zone, red site top-right, left/bottom sealed behind barriers
  sandstone_wm: {
    id: 'sandstone_wm',
    name: 'Sandstone',
    short: 'Sandstone · 2×2',
    mode: 'wingman',
    theme: 'sandstone',
    bounds: { minX: -22, maxX: 20, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'A', center: { x: 10.5, z: -12.5 }, minX: 6.5, maxX: 14.5, minZ: -17.0, maxZ: -8.0 }
    ],
    spawns: {
      t: [
        { x: -16.5, z: 12.0, yaw: Math.PI },
        { x: -16.5, z: 15.0, yaw: Math.PI }
      ],
      ct: [
        { x: 15.5, z: -15.5, yaw: Math.PI * 0.5 },
        { x: 15.5, z: -11.5, yaw: Math.PI * 0.5 }
      ]
    },
    boxes: [
      ...makePerimeter(-22, 20, -20, 20),
      // Barrier sealing dark-grey bottom/left outer area (from blueprint)
      { x: -14.5, y: 2.6, z: -12.5, w: 13.0, h: 5.2, d: 13.0, kind: 'barrier' },
      { x: -2.0, y: 2.6, z: 14.5, w: 20.0, h: 5.2, d: 9.0, kind: 'barrier' },
      { x: 14.5, y: 2.6, z: 11.5, w: 10.0, h: 5.2, d: 15.0, kind: 'barrier' },
      // Central playable structures (corridors to A & Mid fountain)
      { x: -2.0, y: 2.8, z: -3.5, w: 9.5, h: 5.6, d: 3.5, kind: 'wall' },
      { x: 3.5, y: 2.8, z: -11.0, w: 3.0, h: 5.6, d: 6.0, kind: 'wall' },
      { x: -3.5, y: 2.8, z: 5.0, w: 5.5, h: 5.6, d: 4.5, kind: 'wall' },
      { x: 6.5, y: 2.6, z: 2.0, w: 4.5, h: 5.2, d: 5.5, kind: 'wall' },
      // Site A cover crates & Mid cover
      { x: 10.2, y: 0.9, z: -12.0, w: 1.9, h: 1.8, d: 1.9, kind: 'crate' },
      { x: 12.1, y: 0.9, z: -12.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -10.5, y: 0.9, z: 4.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 15.5, y: 0.85, z: -1.5, w: 1.8, h: 1.7, d: 1.8, kind: 'crate' }
    ],
    skyline: [
      { x: -12, y: 8.5, z: -29, w: 18, h: 17, d: 10 },
      { x: 14, y: 9.0, z: -29, w: 16, h: 18, d: 10 },
      { x: 29, y: 7.5, z: 0, w: 10, h: 15, d: 24 },
      { x: -30, y: 8.0, z: 0, w: 10, h: 16, d: 24 }
    ],
    palms: [
      { x: -19, z: 16.5, s: 1.15, ry: 0.6 },
      { x: 17, z: -2.0, s: 1.05, ry: 2.2 }
    ],
    decals: [
      { letter: 'A', dir: 'right', x: 3.5, y: 3.5, z: -9.4, rotY: 0, size: 2.6 }
    ],
    waypoints: [
      { id: 't_sp', x: -16.5, z: 12.5, links: ['west', 'mid_s'] },
      { id: 'west', x: -16.5, z: 2.0, links: ['t_sp', 'mid_w'] },
      { id: 'mid_w', x: -7.5, z: 1.5, links: ['west', 'mid_nw'] },
      { id: 'mid_nw', x: -7.5, z: -15.5, links: ['mid_w', 'fountain'] },
      { id: 'fountain', x: -1.5, z: -16.0, links: ['mid_nw', 'site_a'] },
      { id: 'mid_s', x: -13.5, z: 8.5, links: ['t_sp', 'mid_c'] },
      { id: 'mid_c', x: 1.5, z: 8.5, links: ['mid_s', 'mid_e'] },
      { id: 'mid_e', x: 2.0, z: -0.5, links: ['mid_c', 'mid_ne'] },
      { id: 'mid_ne', x: 6.5, z: -2.0, links: ['mid_e', 'east_s'] },
      { id: 'east_s', x: 10.5, z: -2.5, links: ['mid_ne', 'east'] },
      { id: 'east', x: 12.0, z: -2.5, links: ['east_s', 'site_a_s'] },
      { id: 'site_a_s', x: 15.5, z: -6.5, links: ['east', 'ct_sp'] },
      { id: 'site_a', x: 9.0, z: -16.0, links: ['fountain', 'ct_sp'] },
      { id: 'ct_sp', x: 15.5, z: -13.5, links: ['site_a', 'site_a_s'] }
    ],
    zoneFn: (x, z) => {
      if (x >= 6 && z <= -7.5) return 'ТОЧКА A';
      if (x <= -9 && z >= 8) return 'БАЗА T';
      if (x >= 13 && z <= -10) return 'БАЗА CT';
      if (z <= -6) return 'МИД / ФОНТАН';
      return 'ЦЕНТР';
    }
  },

  // 2) Rust (2×2): upper-right playable zone, bottom-left sealed behind barriers
  rust_wm: {
    id: 'rust_wm',
    name: 'Rust',
    short: 'Rust · 2×2',
    mode: 'wingman',
    theme: 'rust',
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'A', center: { x: 6.5, z: -12.0 }, minX: 2.0, maxX: 11.0, minZ: -16.5, maxZ: -7.5 }
    ],
    spawns: {
      t: [
        { x: -12.0, z: -6.5, yaw: -Math.PI * 0.5 },
        { x: -14.5, z: -4.0, yaw: -Math.PI * 0.5 }
      ],
      ct: [
        { x: 15.0, z: 12.0, yaw: Math.PI },
        { x: 12.0, z: 14.0, yaw: Math.PI }
      ]
    },
    boxes: [
      ...makePerimeter(-20, 20, -20, 20),
      // Barriers sealing dark-grey bottom-left wing
      { x: -10.5, y: 2.6, z: 11.5, w: 17.5, h: 5.2, d: 15.5, kind: 'barrier' },
      { x: -15.5, y: 2.6, z: 1.0, w: 7.5, h: 5.2, d: 7.0, kind: 'barrier' },
      // Industrial hall blocks
      { x: -3.5, y: 2.8, z: -1.5, w: 5.5, h: 5.6, d: 5.5, kind: 'wall' },
      { x: 4.5, y: 2.8, z: 1.5, w: 4.5, h: 5.6, d: 4.5, kind: 'wall' },
      { x: 12.5, y: 2.8, z: -5.5, w: 3.5, h: 5.6, d: 7.5, kind: 'wall' },
      { x: -4.5, y: 2.8, z: -14.5, w: 4.5, h: 5.6, d: 4.5, kind: 'wall' },
      // Crates
      { x: 6.5, y: 0.9, z: -12.0, w: 1.9, h: 1.8, d: 1.9, kind: 'crate' },
      { x: 1.0, y: 0.9, z: 6.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -10.0, y: 0.85, z: -11.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
      { x: 14.0, y: 0.9, z: 4.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' }
    ],
    skyline: [
      { x: -10, y: 9.0, z: -29, w: 18, h: 18, d: 10 },
      { x: 16, y: 8.5, z: -29, w: 14, h: 17, d: 10 },
      { x: 29, y: 7.5, z: 2, w: 10, h: 15, d: 24 }
    ],
    palms: [],
    decals: [
      { letter: 'A', dir: 'right', x: -2.2, y: 3.4, z: -14.5, rotY: Math.PI * 0.5, size: 2.6 }
    ],
    waypoints: [
      { id: 't_sp', x: -12.5, z: -5.5, links: ['nw', 'mid_w'] },
      { id: 'nw', x: -11.5, z: -18.0, links: ['t_sp', 'n_lane'] },
      { id: 'n_lane', x: 0.0, z: -18.0, links: ['nw', 'site_a'] },
      { id: 'mid_w', x: -8.5, z: -1.5, links: ['t_sp', 'mid_nw'] },
      { id: 'mid_nw', x: -7.5, z: -6.5, links: ['mid_w', 'mid_c'] },
      { id: 'mid_c', x: 8.5, z: -6.5, links: ['mid_nw', 'site_a_e', 'east_s'] },
      { id: 'site_a_e', x: 9.5, z: -15.0, links: ['mid_c', 'site_a', 'ne'] },
      { id: 'site_a', x: 5.5, z: -15.0, links: ['n_lane', 'site_a_e', 'ne'] },
      { id: 'ne', x: 16.0, z: -13.5, links: ['site_a', 'east_n'] },
      { id: 'east_n', x: 16.5, z: -2.5, links: ['ne', 'east_m'] },
      { id: 'east_m', x: 16.5, z: 4.5, links: ['east_n', 'ct_sp'] },
      { id: 'east_s', x: 9.5, z: 4.5, links: ['mid_c', 'ct_sp'] },
      { id: 'ct_sp', x: 13.5, z: 12.5, links: ['east_m', 'east_s'] }
    ],
    zoneFn: (x, z) => {
      if (x >= 2 && z <= -7) return 'ТОЧКА A';
      if (x <= -9 && z <= -2) return 'БАЗА T';
      if (x >= 10 && z >= 8) return 'БАЗА CT';
      return 'ПРОМЗОНА';
    }
  },

  // 3) Province (2×2): center & mid-left red site, top and far-right sealed behind barriers
  province_wm: {
    id: 'province_wm',
    name: 'Province',
    short: 'Province · 2×2',
    mode: 'wingman',
    theme: 'province',
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'A', center: { x: -10.5, z: 5.5 }, minX: -14.5, maxX: -6.5, minZ: 1.5, maxZ: 10.0 }
    ],
    spawns: {
      t: [
        { x: 5.5, z: -5.5, yaw: Math.PI * 0.5 },
        { x: 7.5, z: -3.0, yaw: Math.PI * 0.5 }
      ],
      ct: [
        { x: -11.5, z: 15.5, yaw: Math.PI },
        { x: -8.0, z: 15.5, yaw: Math.PI }
      ]
    },
    boxes: [
      ...makePerimeter(-20, 20, -20, 20),
      // Barriers sealing dark-grey top & far-right areas
      { x: 0.0, y: 2.6, z: -15.5, w: 38.0, h: 5.2, d: 7.5, kind: 'barrier' },
      { x: 15.5, y: 2.6, z: 5.5, w: 7.5, h: 5.2, d: 27.5, kind: 'barrier' },
      // Central village buildings
      { x: -3.0, y: 2.8, z: 5.5, w: 4.5, h: 5.6, d: 8.5, kind: 'wall' },
      { x: -11.5, y: 2.8, z: -4.5, w: 6.5, h: 5.6, d: 4.5, kind: 'wall' },
      { x: 5.5, y: 2.8, z: 9.5, w: 6.0, h: 5.6, d: 5.5, kind: 'wall' },
      // Cover
      { x: -10.5, y: 0.9, z: 5.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 2.0, y: 0.9, z: 1.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 2.5, y: 0.85, z: 15.0, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' }
    ],
    skyline: [
      { x: -14, y: 8.0, z: -29, w: 16, h: 16, d: 10 },
      { x: 12, y: 8.5, z: -29, w: 16, h: 17, d: 10 },
      { x: -29, y: 7.5, z: 2, w: 10, h: 15, d: 24 }
    ],
    palms: [
      { x: -16.5, z: 16.5, s: 1.0, ry: 1.1 }
    ],
    decals: [
      { letter: 'A', dir: 'left', x: -5.3, y: 3.4, z: 5.5, rotY: Math.PI * 0.5, size: 2.6 }
    ],
    waypoints: [
      { id: 't_sp', x: 6.0, z: -4.5, links: ['mid_n', 'mid_e'] },
      { id: 'mid_n', x: -2.5, z: -8.5, links: ['t_sp', 'arch_nw', 'mid_c'] },
      { id: 'arch_nw', x: -16.5, z: -8.5, links: ['mid_n', 'arch_w'] },
      { id: 'arch_w', x: -16.5, z: -2.5, links: ['arch_nw', 'site_a'] },
      { id: 'mid_c', x: -1.5, z: -2.5, links: ['mid_n', 'mid_e', 'site_a_n'] },
      { id: 'mid_e', x: 9.5, z: -2.0, links: ['t_sp', 'mid_c', 'alley_se'] },
      { id: 'alley_se', x: 9.5, z: 17.5, links: ['mid_e', 'ct_sp'] },
      { id: 'site_a_n', x: -10.5, z: 0.0, links: ['mid_c', 'site_a'] },
      { id: 'site_a', x: -15.0, z: 6.5, links: ['arch_w', 'site_a_n', 'ct_sp'] },
      { id: 'ct_sp', x: -10.0, z: 17.5, links: ['site_a', 'alley_se'] }
    ],
    zoneFn: (x, z) => {
      if (x <= -6.5 && z >= 1 && z <= 10.5) return 'ТОЧКА A';
      if (z >= 12.5) return 'БАЗА CT';
      if (x >= 2 && z <= -1) return 'БАЗА T';
      return 'ДВОР';
    }
  },

  // 4) Prison (2×2): center/right/bottom octagons playable, left wing sealed behind barriers
  prison_wm: {
    id: 'prison_wm',
    name: 'Prison',
    short: 'Prison · 2×2',
    mode: 'wingman',
    theme: 'prison',
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'A', center: { x: 12.5, z: -5.5 }, minX: 8.5, maxX: 16.5, minZ: -9.5, maxZ: -1.5 }
    ],
    spawns: {
      t: [
        { x: -4.5, z: 14.5, yaw: Math.PI },
        { x: -1.0, z: 14.5, yaw: Math.PI }
      ],
      ct: [
        { x: 11.5, z: 12.5, yaw: Math.PI },
        { x: 14.5, z: 10.5, yaw: Math.PI }
      ]
    },
    boxes: [
      ...makePerimeter(-20, 20, -20, 20),
      // Barrier sealing dark-grey left wing
      { x: -14.0, y: 2.6, z: 0.0, w: 10.5, h: 5.2, d: 38.0, kind: 'barrier' },
      // Cellblock core separating center yard from right ring
      { x: 3.5, y: 2.8, z: -1.5, w: 5.5, h: 5.6, d: 12.0, kind: 'wall' },
      { x: 4.5, y: 2.8, z: 12.0, w: 4.5, h: 5.6, d: 4.5, kind: 'wall' },
      // Center & site pillars/crates
      { x: 12.5, y: 1.0, z: -5.5, w: 2.0, h: 2.0, d: 2.0, kind: 'crate' },
      { x: -3.5, y: 0.9, z: 2.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -3.5, y: 0.9, z: -11.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 13.0, y: 0.9, z: 5.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' }
    ],
    skyline: [
      { x: -10, y: 9.0, z: -29, w: 20, h: 18, d: 10 },
      { x: 16, y: 9.0, z: -29, w: 14, h: 18, d: 10 },
      { x: 29, y: 8.5, z: 0, w: 10, h: 17, d: 24 }
    ],
    palms: [],
    decals: [
      { letter: 'A', dir: 'right', x: 6.3, y: 3.4, z: -5.5, rotY: Math.PI * 0.5, size: 2.6 }
    ],
    waypoints: [
      { id: 't_sp', x: -3.0, z: 14.5, links: ['yard_m', 'south'] },
      { id: 'yard_m', x: -6.5, z: 2.0, links: ['t_sp', 'yard_n'] },
      { id: 'yard_n', x: -6.5, z: -14.5, links: ['yard_m', 'north_e'] },
      { id: 'north_e', x: 10.5, z: -14.5, links: ['yard_n', 'site_a'] },
      { id: 'site_a', x: 15.5, z: -5.5, links: ['north_e', 'east_m'] },
      { id: 'east_m', x: 15.5, z: 5.0, links: ['site_a', 'ct_sp'] },
      { id: 'south', x: 4.5, z: 16.5, links: ['t_sp', 'ct_sp'] },
      { id: 'ct_sp', x: 12.5, z: 12.0, links: ['east_m', 'south'] }
    ],
    zoneFn: (x, z) => {
      if (x >= 8 && z >= -10 && z <= -1) return 'ТОЧКА A';
      if (z >= 10 && x < 2) return 'БАЗА T';
      if (z >= 8 && x >= 9) return 'БАЗА CT';
      return 'КОРПУС';
    }
  },

  // 5) Hanami (2×2): bottom & right playable zone, top/left sealed behind barriers
  hanami_wm: {
    id: 'hanami_wm',
    name: 'Hanami',
    short: 'Hanami · 2×2',
    mode: 'wingman',
    theme: 'hanami',
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'B', center: { x: -9.5, z: 9.5 }, minX: -14.0, maxX: -5.0, minZ: 5.0, maxZ: 14.0 }
    ],
    spawns: {
      t: [
        { x: 14.5, z: 2.5, yaw: -Math.PI * 0.5 },
        { x: 14.5, z: -0.5, yaw: -Math.PI * 0.5 }
      ],
      ct: [
        { x: -13.5, z: 15.0, yaw: 0 },
        { x: -9.5, z: 15.5, yaw: 0 }
      ]
    },
    boxes: [
      ...makePerimeter(-20, 20, -20, 20),
      // Barriers sealing dark-grey top & upper-left zone
      { x: 0.0, y: 2.6, z: -13.5, w: 38.0, h: 5.2, d: 11.5, kind: 'barrier' },
      { x: -13.5, y: 2.6, z: -2.0, w: 11.5, h: 5.2, d: 12.0, kind: 'barrier' },
      // Courtyard pavilions
      { x: 2.5, y: 2.8, z: -2.0, w: 6.5, h: 5.6, d: 4.5, kind: 'wall' },
      { x: 6.5, y: 2.8, z: 8.0, w: 4.5, h: 5.6, d: 5.5, kind: 'wall' },
      // Cover
      { x: -9.5, y: 0.9, z: 9.5, w: 1.9, h: 1.8, d: 1.9, kind: 'crate' },
      { x: -1.5, y: 0.9, z: 11.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 10.5, y: 0.9, z: 2.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' }
    ],
    skyline: [
      { x: -10, y: 8.5, z: -29, w: 18, h: 17, d: 10 },
      { x: 14, y: 8.0, z: -29, w: 16, h: 16, d: 10 }
    ],
    palms: [
      { x: -16.5, z: 16.5, s: 1.05, ry: 0.4 },
      { x: 16.5, z: 16.0, s: 1.0, ry: 2.1 }
    ],
    decals: [
      { letter: 'B', dir: 'left', x: -0.9, y: 3.4, z: -2.0, rotY: 0, size: 2.6 }
    ],
    waypoints: [
      { id: 't_sp', x: 14.5, z: 1.0, links: ['east_s', 'mid_n'] },
      { id: 'mid_n', x: 8.5, z: -5.5, links: ['t_sp', 'mid_w'] },
      { id: 'mid_w', x: -4.0, z: -4.5, links: ['mid_n', 'mid_c'] },
      { id: 'mid_c', x: -2.5, z: 3.5, links: ['mid_w', 'site_b', 'south'] },
      { id: 'east_s', x: 13.5, z: 14.5, links: ['t_sp', 'south'] },
      { id: 'south', x: 1.5, z: 15.0, links: ['east_s', 'mid_c', 'ct_sp'] },
      { id: 'site_b', x: -12.5, z: 7.5, links: ['mid_c', 'ct_sp'] },
      { id: 'ct_sp', x: -11.5, z: 15.0, links: ['site_b', 'south'] }
    ],
    zoneFn: (x, z) => {
      if (x <= -5 && z >= 5 && z <= 14) return 'ТОЧКА B';
      if (x >= 10) return 'БАЗА T';
      if (x <= -7 && z >= 13) return 'БАЗА CT';
      return 'САД';
    }
  },

  // 6) Dune (2×2): center & right playable zone, left side sealed behind barriers
  dune_wm: {
    id: 'dune_wm',
    name: 'Dune',
    short: 'Dune · 2×2',
    mode: 'wingman',
    theme: 'dune',
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'A', center: { x: 11.5, z: 4.5 }, minX: 7.5, maxX: 15.5, minZ: 0.5, maxZ: 8.5 }
    ],
    spawns: {
      t: [
        { x: -1.5, z: -15.5, yaw: 0 },
        { x: 2.0, z: -15.5, yaw: 0 }
      ],
      ct: [
        { x: 1.0, z: 15.0, yaw: Math.PI },
        { x: 4.5, z: 15.0, yaw: Math.PI }
      ]
    },
    boxes: [
      ...makePerimeter(-20, 20, -20, 20),
      // Barrier sealing dark-grey left wing
      { x: -14.0, y: 2.6, z: 0.0, w: 10.5, h: 5.2, d: 38.0, kind: 'barrier' },
      // Central walls separating mid / palace / site A
      { x: 1.5, y: 2.8, z: -4.0, w: 7.5, h: 5.6, d: 3.5, kind: 'wall' },
      { x: 1.0, y: 2.8, z: 5.5, w: 6.5, h: 5.6, d: 3.5, kind: 'wall' },
      { x: 10.5, y: 2.8, z: -7.5, w: 6.5, h: 5.6, d: 4.0, kind: 'wall' },
      // Cover crates
      { x: 11.5, y: 0.9, z: 4.5, w: 1.9, h: 1.8, d: 1.9, kind: 'crate' },
      { x: -5.0, y: 0.9, z: 0.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: 14.5, y: 0.9, z: -1.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' }
    ],
    skyline: [
      { x: -6, y: 8.5, z: -29, w: 18, h: 17, d: 10 },
      { x: 16, y: 9.0, z: -29, w: 16, h: 18, d: 10 },
      { x: 29, y: 7.5, z: 0, w: 10, h: 15, d: 24 }
    ],
    palms: [
      { x: -7.0, z: -16.5, s: 1.15, ry: 0.3 },
      { x: 16.5, z: 16.5, s: 1.1, ry: 2.0 }
    ],
    decals: [
      { letter: 'A', dir: 'right', x: 5.4, y: 3.4, z: 5.5, rotY: 0, size: 2.6 }
    ],
    waypoints: [
      { id: 't_sp', x: 0.0, z: -15.5, links: ['west_n', 'east_n'] },
      { id: 'west_n', x: -6.5, z: -8.5, links: ['t_sp', 'west_c'] },
      { id: 'west_c', x: -6.5, z: 6.5, links: ['west_n', 'ct_sp'] },
      { id: 'east_n', x: 16.5, z: -13.5, links: ['t_sp', 'east_m'] },
      { id: 'east_m', x: 16.5, z: 0.0, links: ['east_n', 'site_a'] },
      { id: 'site_a', x: 14.5, z: 10.5, links: ['east_m', 'ct_sp'] },
      { id: 'ct_sp', x: 2.5, z: 15.0, links: ['west_c', 'site_a'] }
    ],
    zoneFn: (x, z) => {
      if (x >= 7 && z >= 0 && z <= 9) return 'ТОЧКА A';
      if (z <= -12) return 'БАЗА T';
      if (z >= 12) return 'БАЗА CT';
      return 'ДЮНЫ';
    }
  },

  // 7) Breeze (2×2): center, bottom & right plaza playable, top wing sealed behind barriers
  breeze_wm: {
    id: 'breeze_wm',
    name: 'Breeze',
    short: 'Breeze · 2×2',
    mode: 'wingman',
    theme: 'breeze',
    bounds: { minX: -20, maxX: 22, minZ: -20, maxZ: 20 },
    sites: [
      { id: 'A', center: { x: 15.5, z: 1.5 }, minX: 11.5, maxX: 19.5, minZ: -3.0, maxZ: 6.0 }
    ],
    spawns: {
      t: [
        { x: -13.5, z: 14.5, yaw: Math.PI * 0.75 },
        { x: -10.5, z: 15.5, yaw: Math.PI * 0.75 }
      ],
      ct: [
        { x: 13.5, z: 13.5, yaw: Math.PI },
        { x: 16.5, z: 11.5, yaw: Math.PI }
      ]
    },
    boxes: [
      ...makePerimeter(-20, 22, -20, 20),
      // Barrier sealing dark-grey top wing
      { x: 1.0, y: 2.6, z: -13.5, w: 40.0, h: 5.2, d: 11.5, kind: 'barrier' },
      // Mid courtyard & archway walls
      { x: -4.5, y: 2.8, z: -1.5, w: 6.0, h: 5.6, d: 5.0, kind: 'wall' },
      { x: 4.5, y: 2.8, z: 6.5, w: 7.5, h: 5.6, d: 4.5, kind: 'wall' },
      { x: -6.5, y: 2.8, z: 11.0, w: 4.5, h: 5.6, d: 4.0, kind: 'wall' },
      // Cover crates
      { x: 15.5, y: 0.9, z: 1.5, w: 1.9, h: 1.8, d: 1.9, kind: 'crate' },
      { x: 5.0, y: 0.9, z: -1.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
      { x: -13.5, y: 0.9, z: 4.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' }
    ],
    skyline: [
      { x: -10, y: 7.5, z: -29, w: 18, h: 15, d: 10 },
      { x: 16, y: 8.5, z: -29, w: 18, h: 17, d: 10 },
      { x: 31, y: 7.0, z: 2, w: 10, h: 14, d: 24 }
    ],
    palms: [
      { x: -16.5, z: -4.5, s: 1.2, ry: 0.7 },
      { x: 19.0, z: 16.5, s: 1.15, ry: 2.5 }
    ],
    decals: [
      { letter: 'A', dir: 'right', x: 8.4, y: 3.4, z: 6.5, rotY: Math.PI * 0.5, size: 2.6 }
    ],
    waypoints: [
      { id: 't_sp', x: -12.0, z: 14.5, links: ['west', 'south'] },
      { id: 'west', x: -16.5, z: 0.5, links: ['t_sp', 'west_n'] },
      { id: 'west_n', x: -12.5, z: -5.5, links: ['west', 'mid_n'] },
      { id: 'mid_n', x: -1.5, z: -5.5, links: ['west_n', 'bridge'] },
      { id: 'bridge', x: 10.5, z: -4.5, links: ['mid_n', 'east_n'] },
      { id: 'east_n', x: 18.5, z: -4.5, links: ['bridge', 'site_a'] },
      { id: 'site_a', x: 18.5, z: 3.5, links: ['east_n', 'ct_sp'] },
      { id: 'south', x: -1.0, z: 15.5, links: ['t_sp', 'ct_sp'] },
      { id: 'ct_sp', x: 14.5, z: 13.0, links: ['site_a', 'south'] }
    ],
    zoneFn: (x, z) => {
      if (x >= 11 && z >= -3.5 && z <= 6.5) return 'ТОЧКА A';
      if (x <= -8 && z >= 10) return 'БАЗА T';
      if (x >= 10 && z >= 9) return 'БАЗА CT';
      return 'ТЕРРАСА';
    }
  }
};

// Backwards-compatible exports for any helper that still expects defaults
export const MAP_BOUNDS = MAPS.dust2_comp.bounds;
export const MAP_BOXES = MAPS.dust2_comp.boxes;
export const SITE_A = MAPS.dust2_comp.sites[0];
export const SPAWNS = MAPS.dust2_comp.spawns;
export const WAYPOINTS = MAPS.dust2_comp.waypoints;
export const WAYPOINT_MAP = Object.fromEntries(WAYPOINTS.map((w) => [w.id, w]));

export function findWaypointPath(startId, goalId, wpMap = WAYPOINT_MAP) {
  if (startId === goalId) return [goalId];
  const queue = [[startId]];
  const visited = new Set([startId]);
  while (queue.length > 0) {
    const path = queue.shift();
    const last = path[path.length - 1];
    const node = wpMap[last];
    if (!node) continue;
    for (const next of node.links) {
      if (next === goalId) return [...path, next];
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }
  return [goalId];
}

export function nearestWaypoint(x, z, waypoints = WAYPOINTS) {
  let best = waypoints[0];
  let bestD = Infinity;
  for (const w of waypoints) {
    const dx = w.x - x;
    const dz = w.z - z;
    const d = dx * dx + dz * dz;
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

export function getZoneName(x, z, mapDef = MAPS.dust2_comp) {
  return mapDef.zoneFn ? mapDef.zoneFn(x, z) : 'ARENA';
}

export function createPalmTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7d5a3b,
    roughness: 0.95,
    flatShading: true
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x5c8b39,
    roughness: 0.85,
    flatShading: true,
    side: THREE.DoubleSide
  });
  const leafDarkMat = new THREE.MeshStandardMaterial({
    color: 0x456b29,
    roughness: 0.88,
    flatShading: true,
    side: THREE.DoubleSide
  });

  let cy = 0;
  let cx = 0;
  for (let i = 0; i < 6; i++) {
    const rTop = 0.28 - i * 0.025;
    const rBot = 0.34 - i * 0.025;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1.15, 6), trunkMat);
    seg.position.set(cx, cy + 0.55, 0);
    seg.rotation.z = -0.09 - i * 0.025;
    seg.castShadow = true;
    seg.receiveShadow = true;
    g.add(seg);
    cy += 1.05;
    cx += 0.1 + i * 0.03;
  }

  const crown = new THREE.Group();
  crown.position.set(cx, cy + 0.2, 0);
  const fronds = 8;
  for (let i = 0; i < fronds; i++) {
    const angle = (i / fronds) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = angle;
    frondPivot.rotation.z = i % 2 === 0 ? -0.35 : -0.58;

    const geo = new THREE.ConeGeometry(0.65, 3.1, 4);
    geo.scale(0.32, 1, 1);
    const frond = new THREE.Mesh(geo, i % 2 === 0 ? leafMat : leafDarkMat);
    frond.position.set(1.45, 0.2, 0);
    frond.rotation.z = -Math.PI / 2 - 0.15;
    frond.castShadow = true;
    frondPivot.add(frond);
    crown.add(frondPivot);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function buildMap(scene, mapId = 'dust2_comp') {
  const mapDef = MAPS[mapId] || MAPS.dust2_comp;
  const isMirage = mapDef.theme === 'mirage';

  const colliders = [];
  const shootMeshes = [];
  const mapGroup = new THREE.Group();

  // Palette per theme
  const themePalettes = {
    dust:      { base: '#d6bc90', mortar: '#9f8258', trim: 0xc5a87a, ground: 0xffffff, sky: 0xffffff },
    mirage:    { base: '#dfb694', mortar: '#a87452', trim: 0xd29c74, ground: 0xf6dfd0, sky: 0xffead6 },
    sandstone: { base: '#d8c39a', mortar: '#9e8459', trim: 0xc4aa7d, ground: 0xf7eed8, sky: 0xfff3de },
    rust:      { base: '#9e7c6a', mortar: '#5f463c', trim: 0x6b5347, ground: 0xc9b5a6, sky: 0xe3dcd5 },
    province:  { base: '#dfd0bc', mortar: '#a38971', trim: 0xb87654, ground: 0xe8dfd1, sky: 0xf2f6ff },
    prison:    { base: '#9fa6ad', mortar: '#666d75', trim: 0x5c646e, ground: 0xbec5cc, sky: 0xdce6f2 },
    hanami:    { base: '#e2d8d5', mortar: '#a89296', trim: 0xc99ca6, ground: 0xf0e6e4, sky: 0xfceef2 },
    dune:      { base: '#e0bc86', mortar: '#a67b42', trim: 0xc89e62, ground: 0xf7e1bb, sky: 0xfff0d4 },
    breeze:    { base: '#dce3e6', mortar: '#9aaab2', trim: 0x8fa9b8, ground: 0xe6eff2, sky: 0xdcf0ff }
  };
  const pal = themePalettes[mapDef.theme] || themePalettes.dust;
  const wallBase = pal.base;
  const wallMortar = pal.mortar;
  const trimHex = pal.trim;
  const groundTint = pal.ground;
  const skyTint = pal.sky;

  // Sky Dome
  const skyTex = createSkyTexture();
  const skyGeo = new THREE.SphereGeometry(145, 20, 14);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, color: skyTint, side: THREE.BackSide, fog: false });
  mapGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // Ground plane
  const groundTex = createThemedGroundTexture(mapDef.theme, 15);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    color: mapDef.theme === 'dust' || mapDef.theme === 'mirage' ? groundTint : 0xffffff,
    roughness: mapDef.theme === 'breeze' ? 0.86 : 0.96,
    metalness: mapDef.theme === 'rust' ? 0.14 : 0.02
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.userData = { surface: mapDef.theme === 'rust' || mapDef.theme === 'prison' ? 'stone' : 'sand' };
  mapGroup.add(ground);
  shootMeshes.push(ground);

  const wallTexCache = new Map();
  const getWallMat = (w, h, d, tint = 0xffffff) => {
    const repX = Math.max(1, Math.round(Math.max(w, d) / 4));
    const repY = Math.max(1, Math.round(h / 4));
    const key = `${repX}x${repY}_${tint}_${mapDef.theme}`;
    if (!wallTexCache.has(key)) {
      const tex = createThemedWallTexture(wallBase, wallMortar, mapDef.theme, repX, repY);
      wallTexCache.set(
        key,
        new THREE.MeshStandardMaterial({
          map: tex,
          color: tint,
          roughness: mapDef.theme === 'rust' ? 0.68 : mapDef.theme === 'breeze' ? 0.82 : 0.92,
          metalness: mapDef.theme === 'rust' ? 0.35 : 0.02,
          flatShading: true
        })
      );
    }
    return wallTexCache.get(key);
  };

  const crateMat = new THREE.MeshStandardMaterial({
    map: createCrateTexture(),
    color: isMirage ? 0xe8cfb4 : 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.9,
    flatShading: true
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x3b3126,
    roughness: 0.95
  });
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.72,
    metalness: 0.25,
    flatShading: true
  });
  const barrierTopMat = new THREE.MeshStandardMaterial({
    color: 0x3f4754,
    roughness: 0.65,
    flatShading: true
  });

  // Build map boxes
  for (const box of mapDef.boxes) {
    let mat;
    if (box.kind === 'crate') mat = crateMat;
    else if (box.kind === 'trim') mat = trimMat;
    else if (box.kind === 'barrier') mat = barrierMat;
    else mat = getWallMat(box.w, box.h, box.d);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(box.w, box.h, box.d), mat);
    mesh.position.set(box.x, box.y, box.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { surface: box.kind === 'crate' ? 'wood' : 'stone' };
    mapGroup.add(mesh);
    shootMeshes.push(mesh);

    if (box.kind === 'barrier') {
      const topCap = new THREE.Mesh(
        new THREE.BoxGeometry(box.w + 0.15, 0.28, box.d + 0.15),
        barrierTopMat
      );
      topCap.position.set(box.x, box.y + box.h / 2 + 0.12, box.z);
      topCap.receiveShadow = true;
      mapGroup.add(topCap);
    } else if (box.kind === 'wall' && box.y + box.h / 2 > 4.5 && box.h > 3) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(box.w + 0.25, 0.35, box.d + 0.25),
        trimMat
      );
      cap.position.set(box.x, box.y + box.h / 2 + 0.15, box.z);
      cap.receiveShadow = true;
      mapGroup.add(cap);
    }

    colliders.push({
      minX: box.x - box.w / 2,
      maxX: box.x + box.w / 2,
      minY: box.y - box.h / 2,
      maxY: box.y + box.h / 2,
      minZ: box.z - box.d / 2,
      maxZ: box.z + box.d / 2,
      kind: box.kind
    });
  }

  // Mirage subtle terracotta stripe accents on perimeter walls for unmistakable map identity
  if (isMirage) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xb86442, roughness: 0.9 });
    const { minX, maxX, minZ, maxZ } = mapDef.bounds;
    const stripeN = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, 0.55, 0.25), stripeMat);
    stripeN.position.set((minX + maxX) / 2, 2.2, minZ + 0.12);
    const stripeS = stripeN.clone();
    stripeS.position.set((minX + maxX) / 2, 2.2, maxZ - 0.12);
    mapGroup.add(stripeN, stripeS);
  }

  // Visual theme landmarks (non-blocking props for instant Standoff 2 map recognition)
  const { minX: bMinX, maxX: bMaxX, minZ: bMinZ, maxZ: bMaxZ } = mapDef.bounds;
  if (mapDef.theme === 'rust') {
    const rustSteel = new THREE.MeshStandardMaterial({ color: 0x8f4627, roughness: 0.55, metalness: 0.65, flatShading: true });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x363b42, roughness: 0.5, metalness: 0.72, flatShading: true });
    // Industrial storage tanks & crane silhouette outside walls
    const tank1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 9.5, 10), rustSteel);
    tank1.position.set(bMaxX + 5.5, 4.75, -10);
    const tank2 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 7.8, 10), darkSteel);
    tank2.position.set(bMaxX + 5.5, 3.9, -2.5);
    // Overhead crane tower beyond north wall
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 18, 1.1), rustSteel);
    mast.position.set(-4, 9, bMinZ - 7);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(20, 0.9, 1.0), rustSteel);
    boom.position.set(4, 17.5, bMinZ - 7);
    mapGroup.add(tank1, tank2, mast, boom);
  } else if (mapDef.theme === 'prison') {
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6edf4, roughness: 0.95, flatShading: true });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.48, metalness: 0.75, flatShading: true });
    // Snow drifts on top of perimeter & barrier blocks
    for (const box of mapDef.boxes) {
      if (box.kind === 'barrier') {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(box.w - 0.2, 0.22, box.d - 0.2), snowMat);
        cap.position.set(box.x, box.y + box.h / 2 + 0.34, box.z);
        mapGroup.add(cap);
      }
    }
    // Panopticon central guard tower silhouette outside playable bounds
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 16, 8), new THREE.MeshStandardMaterial({ color: 0x6f7882, roughness: 0.88, flatShading: true }));
    tower.position.set(bMinX - 8, 8, -4);
    const towerCap = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 1.8, 8), steelMat);
    towerCap.position.set(bMinX - 8, 16.5, -4);
    // Steel fence rail along north & east walls
    for (let x = bMinX + 2; x <= bMaxX - 2; x += 4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), steelMat);
      post.position.set(x, 8.7, bMinZ + 0.3);
      mapGroup.add(post);
    }
    mapGroup.add(tower, towerCap);
  } else if (mapDef.theme === 'province') {
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xb5593b, roughness: 0.86, flatShading: true });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x4b6e3c, roughness: 0.9, flatShading: true });
    // Sloped terracotta roof eaves on skyline buildings
    for (const b of mapDef.skyline) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.62, 3.2, 4), tileMat);
      roof.position.set(b.x, b.y + b.h / 2 + 1.6, b.z);
      roof.rotation.y = Math.PI / 4;
      mapGroup.add(roof);
    }
    // Decorative cypress accents outside perimeter
    for (const [cx, cz] of [[bMinX - 2.5, -8], [bMinX - 2.5, 8], [bMaxX + 2.5, -5]]) {
      const cy = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.2, 6), bushMat);
      cy.position.set(cx, 3.1, cz);
      mapGroup.add(cy);
    }
  } else if (mapDef.theme === 'hanami') {
    const roofDark = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.72, flatShading: true });
    const toriiRed = new THREE.MeshStandardMaterial({ color: 0x9e3438, roughness: 0.78, flatShading: true });
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3829, roughness: 0.92, flatShading: true });
    const blossomMat = new THREE.MeshStandardMaterial({ color: 0xeca4b8, roughness: 0.86, flatShading: true });
    // Dark ceramic Japanese roof caps on interior walls
    for (const box of mapDef.boxes) {
      if (box.kind === 'wall' && box.w >= 4 && box.d >= 4) {
        const overhang = new THREE.Mesh(new THREE.BoxGeometry(box.w + 1.1, 0.55, box.d + 1.1), roofDark);
        overhang.position.set(box.x, box.y + box.h / 2 + 0.45, box.z);
        mapGroup.add(overhang);
      }
    }
    // Subtle Torii beam accent above barrier/perimeter (north side)
    const toriiBeam = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.6, 0.7), toriiRed);
    toriiBeam.position.set(0, 8.6, bMinZ + 0.5);
    mapGroup.add(toriiBeam);
    // Selective cherry blossom trees (only 2 accent trees, outside narrow paths)
    for (const [tx, tz] of [[bMinX + 2.8, bMaxZ - 3.0], [bMaxX - 2.8, bMaxZ - 3.0]]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 3.6, 6), barkMat);
      trunk.position.set(tx, 1.8, tz);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), blossomMat);
      crown.scale.set(1.25, 0.72, 1.25);
      crown.position.set(tx, 4.3, tz);
      mapGroup.add(trunk, crown);
    }
  } else if (mapDef.theme === 'dune') {
    const turqMat = new THREE.MeshStandardMaterial({ color: 0x2e9ca8, roughness: 0.42, metalness: 0.12, flatShading: true });
    const awningA = new THREE.MeshStandardMaterial({ color: 0xb85c38, roughness: 0.9, side: THREE.DoubleSide });
    const awningB = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.9, side: THREE.DoubleSide });
    // Decorative turquoise canal strip along outer side edge (visual landmark)
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(3.2, bMaxZ - bMinZ - 4), turqMat);
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(bMaxX + 2.8, 0.08, 0);
    mapGroup.add(canal);
    // Marketplace awning canopies above wall tops
    for (let i = 0; i < 3; i++) {
      const aw = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 2.6), i % 2 === 0 ? awningA : awningB);
      aw.position.set(-1.5 + i * 7.0, 4.2, bMinZ + 1.5);
      aw.rotation.x = 0.22;
      mapGroup.add(aw);
    }
    // Desert dome silhouette on skyline
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd4a96a, roughness: 0.85, flatShading: true }));
    dome.position.set(12, 12, bMinZ - 10);
    mapGroup.add(dome);
  } else if (mapDef.theme === 'breeze') {
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2f7ec4, roughness: 0.65, flatShading: true });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.8, flatShading: true });
    // Crisp Greek blue trim bands along perimeter walls
    const sN = new THREE.Mesh(new THREE.BoxGeometry(bMaxX - bMinX, 0.65, 0.3), blueMat);
    sN.position.set((bMinX + bMaxX) / 2, 5.2, bMinZ + 0.18);
    const sS = sN.clone();
    sS.position.set((bMinX + bMaxX) / 2, 5.2, bMaxZ - 0.18);
    mapGroup.add(sN, sS);
    // Iconic Greek blue dome perched on white skyline villa
    const villa = new THREE.Mesh(new THREE.BoxGeometry(9, 7, 7), whiteMat);
    villa.position.set(bMaxX + 6, 3.5, -2);
    const gDome = new THREE.Mesh(new THREE.SphereGeometry(3.1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), blueMat);
    gDome.position.set(bMaxX + 6, 7.0, -2);
    mapGroup.add(villa, gDome);
  } else if (mapDef.theme === 'sandstone') {
    // Low-poly stone fountain ring near mid/fountain landmark
    const fStone = new THREE.MeshStandardMaterial({ color: 0xc2aa82, roughness: 0.88, flatShading: true });
    const fRing = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.55, 8), fStone);
    fRing.position.set(-1.5, 0.27, -16.0);
    const fWater = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x4b8aa8, roughness: 0.3 }));
    fWater.position.set(-1.5, 0.28, -16.0);
    mapGroup.add(fRing, fWater);
  }

  // Skyline buildings
  for (const b of mapDef.skyline) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      getWallMat(b.w, b.h, b.d, isMirage ? 0xf5d6bf : 0xf2e6cf)
    );
    mesh.position.set(b.x, b.y, b.z);
    mapGroup.add(mesh);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 0.5, b.d + 0.6), trimMat);
    rim.position.set(b.x, b.y + b.h / 2 + 0.2, b.z);
    mapGroup.add(rim);

    const winZ = b.z < 0 ? b.z + b.d / 2 + 0.08 : b.z - b.d / 2 - 0.08;
    for (let i = -1; i <= 1; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.18), windowMat);
      win.position.set(b.x + i * 3.0, b.y + b.h * 0.18, winZ);
      mapGroup.add(win);
    }
  }

  // Spray-painted Site decals
  for (const d of mapDef.decals) {
    const tex = createSiteDecalTexture(d.letter, d.dir);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(d.size || 2.8, d.size || 2.8), mat);
    m.position.set(d.x, d.y, d.z);
    m.rotation.y = d.rotY || 0;
    mapGroup.add(m);
  }

  // Bomb site ground zones (A &/or B)
  for (const site of mapDef.sites) {
    const tex = createBombZoneTexture(site.id);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false
    });
    const zoneW = site.maxX - site.minX;
    const zoneD = site.maxZ - site.minZ;
    const zoneMesh = new THREE.Mesh(new THREE.PlaneGeometry(zoneW, zoneD), mat);
    zoneMesh.rotation.x = -Math.PI / 2;
    zoneMesh.position.set(site.center.x, 0.03, site.center.z);
    mapGroup.add(zoneMesh);
  }

  // Low-poly palms
  for (const p of mapDef.palms) {
    const palm = createPalmTree(p.s);
    palm.position.set(p.x, 0, p.z);
    palm.rotation.y = p.ry;
    mapGroup.add(palm);
  }

  scene.add(mapGroup);
  return { mapGroup, colliders, shootMeshes, mapDef };
}

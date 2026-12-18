import * as THREE from 'three';
import {
  createSandstoneTexture,
  createGroundTexture,
  createCrateTexture,
  createSiteADecalTexture,
  createBombZoneTexture,
  createSkyTexture
} from './textures.js';

export const MAP_BOUNDS = { minX: -26, maxX: 26, minZ: -26, maxZ: 26 };

export const SITE_A = {
  center: new THREE.Vector3(4, 0, -10),
  minX: -1.5,
  maxX: 9.5,
  minZ: -14.5,
  maxZ: -5.5,
  plantSpots: [
    new THREE.Vector3(3.6, 0, -9.8),
    new THREE.Vector3(6.2, 0, -11.4),
    new THREE.Vector3(1.5, 0, -8.5)
  ]
};

export const SPAWNS = {
  t: [
    { x: -3.2, z: 22.0, yaw: Math.PI },
    { x: -0.8, z: 22.4, yaw: Math.PI },
    { x: 1.6, z: 22.4, yaw: Math.PI },
    { x: 4.0, z: 22.0, yaw: Math.PI }
  ],
  ct: [
    { x: -3.4, z: -22.0, yaw: 0 },
    { x: -1.0, z: -22.4, yaw: 0 },
    { x: 1.4, z: -22.4, yaw: 0 },
    { x: 3.8, z: -22.0, yaw: 0 }
  ]
};

// Solid axis-aligned boxes: { x, y, z, w, h, d, kind, collide? }
// y is CENTER height
export const MAP_BOXES = [
  // Outer perimeter sandstone walls
  { x: 0, y: 3.8, z: -27, w: 56, h: 7.6, d: 2, kind: 'wall' },
  { x: 0, y: 3.8, z: 27, w: 56, h: 7.6, d: 2, kind: 'wall' },
  { x: -27, y: 3.8, z: 0, w: 2, h: 7.6, d: 56, kind: 'wall' },
  { x: 27, y: 3.8, z: 0, w: 2, h: 7.6, d: 56, kind: 'wall' },

  // Lane dividers (south half -> creates Long A, Mid, West Flank)
  { x: 8, y: 2.9, z: 12, w: 2.2, h: 5.8, d: 13.5, kind: 'wall' },
  { x: -8, y: 2.9, z: 12, w: 2.2, h: 5.8, d: 13.5, kind: 'wall' },

  // Mid-north bunker wall separating West Flank from Mid
  { x: -13, y: 2.7, z: -2, w: 9.5, h: 5.4, d: 2.4, kind: 'wall' },

  // Iconic Long A Archway pillars + lintel (walkable underneath!)
  { x: 10.6, y: 3.2, z: -1, w: 3.4, h: 6.4, d: 2.6, kind: 'wall' },
  { x: 23.0, y: 3.2, z: -1, w: 6.4, h: 6.4, d: 2.6, kind: 'wall' },
  { x: 16.0, y: 5.6, z: -1, w: 12.0, h: 2.4, d: 2.8, kind: 'wall' }, // arch top beam

  // North CT spawn side wings creating clear choke points to Site A
  { x: -16.5, y: 2.8, z: -16.5, w: 13, h: 5.6, d: 2.2, kind: 'wall' },
  { x: 16.5, y: 2.8, z: -16.5, w: 13, h: 5.6, d: 2.2, kind: 'wall' },

  // Elevated decorative arch beam over CT-to-A entrance
  { x: 0, y: 5.8, z: -16.5, w: 21, h: 1.8, d: 2.4, kind: 'wall' },

  // Tactical wooden crates — Site A
  { x: 5.2, y: 0.9, z: -8.6, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
  { x: 7.1, y: 0.9, z: -8.6, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
  { x: 6.15, y: 2.45, z: -8.6, w: 1.3, h: 1.3, d: 1.3, kind: 'crate' },
  { x: -1.6, y: 0.85, z: -11.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },

  // Cover crates — Long A
  { x: 17.5, y: 0.85, z: 9.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
  { x: 19.3, y: 0.85, z: 9.5, w: 1.7, h: 1.7, d: 1.7, kind: 'crate' },
  { x: 13.5, y: 0.8, z: 16.0, w: 1.6, h: 1.6, d: 1.6, kind: 'crate' },

  // Cover crates — Mid
  { x: 0.0, y: 0.9, z: 10.5, w: 2.0, h: 1.8, d: 1.8, kind: 'crate' },
  { x: -3.2, y: 0.8, z: 3.2, w: 1.6, h: 1.6, d: 1.6, kind: 'crate' },
  { x: 2.5, y: 0.8, z: -1.5, w: 1.6, h: 1.6, d: 1.6, kind: 'crate' },

  // Cover crates — West Flank
  { x: -18.5, y: 0.9, z: 9.0, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
  { x: -17.0, y: 0.9, z: -9.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },
  { x: -15.2, y: 0.9, z: -9.5, w: 1.8, h: 1.8, d: 1.8, kind: 'crate' },

  // Cover crates — T Spawn & CT Spawn
  { x: 0.5, y: 0.8, z: 18.8, w: 2.0, h: 1.6, d: 1.4, kind: 'crate' },
  { x: -5.8, y: 0.8, z: -20.5, w: 1.7, h: 1.6, d: 1.7, kind: 'crate' },
  { x: 6.2, y: 0.8, z: -20.5, w: 1.7, h: 1.6, d: 1.7, kind: 'crate' },

  // Small sandstone pillars on Site A flanks (low cover / visual rhythm)
  { x: 10.5, y: 1.1, z: -12.5, w: 1.4, h: 2.2, d: 1.4, kind: 'trim' },
  { x: -6.2, y: 1.1, z: -10.0, w: 1.4, h: 2.2, d: 1.4, kind: 'trim' }
];

// Decorative skyline buildings behind perimeter (no collision needed)
const SKYLINE_BUILDINGS = [
  { x: -24, y: 7.5, z: -34, w: 12, h: 15, d: 10 },
  { x: -8, y: 9.0, z: -36, w: 10, h: 18, d: 9 },
  { x: 12, y: 8.2, z: -35, w: 15, h: 16.4, d: 11 },
  { x: 33, y: 8.0, z: -16, w: 10, h: 16, d: 14 },
  { x: 34, y: 6.8, z: 6, w: 10, h: 13.6, d: 14 },
  { x: -34, y: 7.2, z: -8, w: 11, h: 14.4, d: 15 },
  { x: -34, y: 6.2, z: 14, w: 10, h: 12.4, d: 12 },
  { x: 0, y: 7.0, z: 35, w: 22, h: 14, d: 10 }
];

// Named zones for HUD callout
export function getZoneName(x, z) {
  if (z >= 18) return 'БАЗА T';
  if (z <= -17.5) return 'БАЗА CT';
  if (x >= -1.5 && x <= 10.5 && z >= -15 && z <= -5) return 'ТОЧКА A';
  if (x >= 9.5 && z > -6 && z < 18) return 'ДЛИНА A';
  if (x <= -9.5 && z < 18 && z > -16) return 'ФЛАНГ / ТЕМНАЯ';
  if (z <= -5) return 'ПЛОЩАДЬ A';
  return 'ЦЕНТР (MID)';
}

// Bot Navigation Waypoint Graph (all edges verified wall-free!)
export const WAYPOINTS = [
  { id: 't_spawn', x: -3.2, z: 21.5, links: ['t_long', 't_mid', 't_west'] },
  { id: 't_long', x: 16, z: 20.5, links: ['t_spawn', 'long_mid'] },
  { id: 'long_mid', x: 15.0, z: 12.5, links: ['t_long', 'long_arch'] },
  { id: 'long_arch', x: 16.0, z: -1.0, links: ['long_mid', 'long_exit'] },
  { id: 'long_exit', x: 15.0, z: -8.0, links: ['long_arch', 'site_a_east', 'site_a_north'] },

  { id: 't_mid', x: -3.5, z: 16.5, links: ['t_spawn', 'mid_s'] },
  { id: 'mid_s', x: -3.5, z: 10.5, links: ['t_mid', 'mid_c'] },
  { id: 'mid_c', x: -0.2, z: 2.5, links: ['mid_s', 'site_a_south', 'long_arch_side'] },
  { id: 'long_arch_side', x: 5.8, z: 2.0, links: ['mid_c', 'site_a_east_s'] },
  { id: 'site_a_east_s', x: 5.8, z: -5.2, links: ['long_arch_side', 'site_a_south'] },
  { id: 'site_a_south', x: -0.2, z: -5.2, links: ['mid_c', 'site_a_east_s', 'site_a_center', 'site_a_west'] },

  { id: 't_west', x: -16, z: 19.5, links: ['t_spawn', 'west_mid'] },
  { id: 'west_mid', x: -21.5, z: 8.5, links: ['t_west', 'west_north'] },
  { id: 'west_north', x: -21.5, z: -6.2, links: ['west_mid', 'site_a_west'] },
  { id: 'site_a_west', x: -4.2, z: -6.2, links: ['west_north', 'site_a_south', 'site_a_west_n'] },
  { id: 'site_a_west_n', x: -4.2, z: -13.8, links: ['site_a_west', 'site_a_north', 'ct_gate'] },

  { id: 'site_a_center', x: 2.8, z: -11.4, links: ['site_a_south', 'site_a_east', 'site_a_north'] },
  { id: 'site_a_east', x: 8.6, z: -11.4, links: ['long_exit', 'site_a_center', 'site_a_north'] },
  { id: 'site_a_north', x: 3.6, z: -14.2, links: ['site_a_center', 'site_a_west_n', 'site_a_east', 'long_exit', 'ct_gate'] },
  { id: 'ct_gate', x: 0, z: -16.5, links: ['site_a_north', 'site_a_west_n', 'ct_spawn'] },
  { id: 'ct_spawn', x: 0, z: -21.5, links: ['ct_gate'] }
];

export const WAYPOINT_MAP = Object.fromEntries(WAYPOINTS.map((w) => [w.id, w]));

export function findWaypointPath(startId, goalId) {
  if (startId === goalId) return [goalId];
  const queue = [[startId]];
  const visited = new Set([startId]);
  while (queue.length > 0) {
    const path = queue.shift();
    const last = path[path.length - 1];
    const node = WAYPOINT_MAP[last];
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

export function nearestWaypoint(x, z) {
  let best = WAYPOINTS[0];
  let bestD = Infinity;
  for (const w of WAYPOINTS) {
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

  // Slightly curved low-poly trunk segments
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

  // Crown fronds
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

export function buildMap(scene) {
  const colliders = [];
  const shootMeshes = [];
  const mapGroup = new THREE.Group();

  // Sky Dome matching cover blue->desert horizon
  const skyTex = createSkyTexture();
  const skyGeo = new THREE.SphereGeometry(140, 20, 14);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  mapGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // Sunlit sandy ground plane
  const groundTex = createGroundTexture(15);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.96,
    metalness: 0.02
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.userData = { surface: 'sand' };
  mapGroup.add(ground);
  shootMeshes.push(ground);

  // Materials
  const wallTexCache = new Map();
  const getWallMat = (w, h, d, tint = 0xffffff) => {
    const repX = Math.max(1, Math.round(Math.max(w, d) / 4));
    const repY = Math.max(1, Math.round(h / 4));
    const key = `${repX}x${repY}_${tint}`;
    if (!wallTexCache.has(key)) {
      const tex = createSandstoneTexture('#d6bc90', '#9f8258', repX, repY);
      wallTexCache.set(
        key,
        new THREE.MeshStandardMaterial({
          map: tex,
          color: tint,
          roughness: 0.92,
          metalness: 0.02,
          flatShading: true
        })
      );
    }
    return wallTexCache.get(key);
  };

  const crateTex = createCrateTexture();
  const crateMat = new THREE.MeshStandardMaterial({
    map: crateTex,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xc5a87a,
    roughness: 0.9,
    flatShading: true
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x3b3126,
    roughness: 0.95
  });

  // Build map boxes
  for (const box of MAP_BOXES) {
    let mat;
    if (box.kind === 'crate') mat = crateMat;
    else if (box.kind === 'trim') mat = trimMat;
    else mat = getWallMat(box.w, box.h, box.d);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(box.w, box.h, box.d), mat);
    mesh.position.set(box.x, box.y, box.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { surface: box.kind === 'crate' ? 'wood' : 'stone' };
    mapGroup.add(mesh);
    shootMeshes.push(mesh);

    // Subtle sandstone parapet cap on walls
    if (box.kind === 'wall' && box.y + box.h / 2 > 4.5 && box.h > 3) {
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

  // Decorative background skyline buildings with recessed windows (Dust 2 vibes!)
  for (const b of SKYLINE_BUILDINGS) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      getWallMat(b.w, b.h, b.d, 0xf2e6cf)
    );
    mesh.position.set(b.x, b.y, b.z);
    mapGroup.add(mesh);

    // Rooftop rim
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.6, 0.5, b.d + 0.6),
      trimMat
    );
    rim.position.set(b.x, b.y + b.h / 2 + 0.2, b.z);
    mapGroup.add(rim);

    // Simple dark window slits facing center
    const winZ = b.z < 0 ? b.z + b.d / 2 + 0.08 : b.z - b.d / 2 - 0.08;
    if (Math.abs(b.x) < 28) {
      for (let i = -1; i <= 1; i++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.18), windowMat);
        win.position.set(b.x + i * 3.0, b.y + b.h * 0.18, winZ);
        mapGroup.add(win);
      }
    }
  }

  // Iconic red spray-painted "A ←" sign on Site A archway & flank walls!
  const decalTex = createSiteADecalTexture();
  const decalMat = new THREE.MeshBasicMaterial({
    map: decalTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  const decalSouth = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), decalMat);
  decalSouth.position.set(16.0, 5.5, 0.45); // On Long A arch facing T push
  mapGroup.add(decalSouth);

  const decalMid = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), decalMat);
  decalMid.position.set(10.6, 3.4, 0.35);
  mapGroup.add(decalMid);

  const decalBack = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), decalMat);
  decalBack.position.set(14.5, 3.3, -15.32);
  mapGroup.add(decalBack);

  // Bombsite A ground marker
  const zoneTex = createBombZoneTexture();
  const zoneMat = new THREE.MeshBasicMaterial({
    map: zoneTex,
    transparent: true,
    depthWrite: false
  });
  const zoneW = SITE_A.maxX - SITE_A.minX;
  const zoneD = SITE_A.maxZ - SITE_A.minZ;
  const zoneMesh = new THREE.Mesh(new THREE.PlaneGeometry(zoneW, zoneD), zoneMat);
  zoneMesh.rotation.x = -Math.PI / 2;
  zoneMesh.position.set(SITE_A.center.x, 0.03, SITE_A.center.z);
  mapGroup.add(zoneMesh);

  // Low-poly desert palm trees matching cover artwork
  const palms = [
    { x: -24.0, z: -22.5, s: 1.25, ry: 0.4 },
    { x: 24.0, z: -22.0, s: 1.1, ry: 2.1 },
    { x: 24.2, z: 15.0, s: 1.05, ry: -1.1 },
    { x: -24.0, z: 18.0, s: 1.0, ry: 0.9 }
  ];
  for (const p of palms) {
    const palm = createPalmTree(p.s);
    palm.position.set(p.x, 0, p.z);
    palm.rotation.y = p.ry;
    mapGroup.add(palm);
  }

  scene.add(mapGroup);
  return { mapGroup, colliders, shootMeshes };
}

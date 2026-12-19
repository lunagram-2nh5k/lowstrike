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

// B bombsite is placed in the west courtyard on Dust and reused by the
// ranked map variants. The same data drives planting, bot decisions and radar.
export const SITE_B = {
  center: new THREE.Vector3(-18, 0, -11), minX: -23, maxX: -13, minZ: -16, maxZ: -7,
  plantSpots: [new THREE.Vector3(-18,0,-11),new THREE.Vector3(-20,0,-13),new THREE.Vector3(-16,0,-9)]
};

export const SPAWNS = {
  t: [
    { x: -3.2, z: 22.0, yaw: Math.PI },
    { x: -0.8, z: 22.4, yaw: Math.PI },
    { x: 1.6, z: 22.4, yaw: Math.PI },
    { x: 4.0, z: 22.0, yaw: Math.PI },
    { x: -5.6, z: 22.0, yaw: Math.PI }
  ],
  ct: [
    { x: -3.4, z: -22.0, yaw: 0 },
    { x: -1.0, z: -22.4, yaw: 0 },
    { x: 1.4, z: -22.4, yaw: 0 },
    { x: 3.8, z: -22.0, yaw: 0 },
    { x: 6.2, z: -22.0, yaw: 0 }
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
  if (x >= SITE_B.minX && x <= SITE_B.maxX && z >= SITE_B.minZ && z <= SITE_B.maxZ) return 'ТОЧКА B';
  if (ACTIVE_MAP.endsWith('mini') && Math.abs(x) < 3 && Math.abs(z) < 3) return 'MID';
  if (ACTIVE_MAP.startsWith('duel')) return 'АРЕНА';
  if (x >= SITE_A.minX && x <= SITE_A.maxX && z >= SITE_A.minZ && z <= SITE_A.maxZ) return 'ТОЧКА A';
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

const BASE_BOXES = MAP_BOXES.map(b=>({...b}));
const BASE_WPS = WAYPOINTS.map(w=>({...w,links:[...w.links]}));
const BASE_SPAWNS = Object.fromEntries(Object.entries(SPAWNS).map(([t,a])=>[t,a.map(s=>({...s}))]));
const BASE_SITES = [SITE_A,SITE_B].map(s=>({center:s.center.clone(),minX:s.minX,maxX:s.maxX,minZ:s.minZ,maxZ:s.maxZ,plantSpots:s.plantSpots.map(p=>p.clone())}));
export let ACTIVE_MAP = 'dust';
const MAP_SHAPES = {
  dust:{scale:1,turn:0,b:true}, mirage:{scale:1,turn:1,b:true}, 'dust-mini':{scale:.78,turn:0,b:false},
  'mirage-mini':{scale:.78,turn:1,b:false}, 'duel-yard':{scale:.72,turn:0,b:false}, 'duel-hangar':{scale:.72,turn:1,b:false}
};
function xy(x,z,k,turn){let a=x*k,b=z*k;for(let i=0;i<turn;i++)[a,b]=[b,-a];return[a,b]}
function rankedLayout(id){
  const mini=id.includes('mini'), duel=id.startsWith('duel'), mirage=id.includes('mirage'), R=duel?17:mini?20:26, wall=(x,z,w,d,h=5.6)=>({x,y:h/2,z,w,h,d,kind:'wall'}), crate=(x,z,w=2,d=2,h=1.8)=>({x,y:h/2,z,w,h,d,kind:'crate'});
  const b=[]; b.push(wall(0,-R,2*R,1.5),wall(0,R,2*R,1.5),wall(-R,0,1.5,2*R),wall(R,0,1.5,2*R));
  if(id==='mirage') b.push(wall(-8,1,2,24),wall(8,-2,2,22),wall(0,-12,18,2),wall(0,13,20,2),wall(-15,-10,10,2),crate(-5,7),crate(3,2),crate(12,-8),crate(-12,14),wall(0,-1,10,1.5,3));
  else if(id==='dust-mini') b.push(wall(-7,1,1.4,19),wall(7,2,1.4,16),wall(0,-7,13,1.4),crate(-11,5),crate(11,7),crate(-4,12),crate(4,-2));
  else if(id==='mirage-mini') b.push(wall(-10,0,1.4,16),wall(10,0,1.4,16),wall(0,-7,19,1.4),wall(0,8,12,1.4),crate(-5,2),crate(6,5),crate(0,-1));
  else if(id==='duel-yard') b.push(wall(-6,0,1.2,19),wall(6,0,1.2,19),wall(0,-9,13,1.2),wall(0,9,13,1.2),crate(-3,-5,2,2),crate(3,5,2,2),crate(0,0,3,2));
  else if(id==='duel-hangar') b.push(wall(-10,-5,1.3,15),wall(10,5,1.3,15),wall(0,-11,19,1.3),wall(0,11,19,1.3),wall(-4,0,1.2,10,4),wall(4,0,1.2,10,4),crate(0,0,2,3));
  const nodes=[
    {id:'t_spawn',x:0,z:mini?16:duel?0:22,links:['mid_s','west_mid','long_mid']},
    {id:'mid_s',x:0,z:mini?7:duel?0:9,links:['t_spawn','mid_c','west_mid','long_mid']},
    {id:'mid_c',x:0,z:0,links:['mid_s','site_a_center','west_north','long_exit']},
    {id:'west_mid',x:-R*.55,z:mini?1:duel?0:7,links:['t_spawn','mid_s','west_north']},
    {id:'west_north',x:-R*.55,z:-R*.45,links:['west_mid','site_a_west','site_a_center','ct_gate']},
    {id:'long_mid',x:R*.55,z:mini?2:duel?0:7,links:['t_spawn','mid_s','long_exit']},
    {id:'long_exit',x:R*.55,z:-R*.45,links:['long_mid','site_a_east','site_a_center','ct_gate']},
    {id:'site_a_west',x:-5,z:-R*.65,links:['west_north','site_a_center','ct_gate']},
    {id:'site_a_center',x:0,z:-R*.65,links:['mid_c','west_north','long_exit','site_a_west','site_a_east','ct_gate']},
    {id:'site_a_east',x:5,z:-R*.65,links:['long_exit','site_a_center','ct_gate']},
    {id:'ct_gate',x:0,z:-R*.82,links:['site_a_center','site_a_west','site_a_east','ct_spawn']},
    {id:'ct_spawn',x:0,z:duel?0:-R*.9,links:['ct_gate']}
  ];
  if(duel){nodes[0].x=-12;nodes[0].z=0;nodes[0].links=['mid_c'];nodes[11].x=12;nodes[11].z=0;nodes[11].links=['mid_c'];}
  const spawn=(team)=>Array.from({length:5},(_,i)=>duel?{x:team==='t'?-12:12,z:(i-2)*1.2,yaw:team==='t'?Math.PI/2:-Math.PI/2}: {x:(i-2)*1.5,z:team==='t'?R*.86:-R*.86,yaw:team==='t'?Math.PI:0});
  return {boxes:b,nodes,spawns:{t:spawn('t'),ct:spawn('ct')},R,mini,duel,mirage};
}
export function setActiveMap(id='dust') {
  const shape=MAP_SHAPES[id]||MAP_SHAPES.dust; ACTIVE_MAP=MAP_SHAPES[id]?id:'dust';
  MAP_BOXES.splice(0,MAP_BOXES.length,...BASE_BOXES.map(o=>{const [x,z]=xy(o.x,o.z,shape.scale,shape.turn);return{...o,x,z,w:Math.max(o.kind==='wall'?1.2:.7,o.w*shape.scale),d:Math.max(o.kind==='wall'?1.2:.7,o.d*shape.scale),h:Math.max(.8,o.h*shape.scale),y:Math.max(.5,o.y*shape.scale)}}));
  WAYPOINTS.splice(0,WAYPOINTS.length,...BASE_WPS.map(w=>{const[x,z]=xy(w.x,w.z,shape.scale,shape.turn);return{...w,x,z}}));
  for(const k of Object.keys(WAYPOINT_MAP))delete WAYPOINT_MAP[k];Object.assign(WAYPOINT_MAP,Object.fromEntries(WAYPOINTS.map(w=>[w.id,w])));
  for(const t of ['ct','t']) SPAWNS[t].splice(0,SPAWNS[t].length,...BASE_SPAWNS[t].map(s=>{const[x,z]=xy(s.x,s.z,shape.scale,shape.turn);return{x,z,yaw:s.yaw+shape.turn*Math.PI/2}}));
  for(const [dst,src] of [[SITE_A,BASE_SITES[0]],[SITE_B,BASE_SITES[1]]]){const[cx,cz]=xy(src.center.x,src.center.z,shape.scale,shape.turn);dst.center.set(cx,0,cz);const corners=[[src.minX,src.minZ],[src.maxX,src.maxZ]].map(([x,z])=>xy(x,z,shape.scale,shape.turn));dst.minX=Math.min(...corners.map(p=>p[0]));dst.maxX=Math.max(...corners.map(p=>p[0]));dst.minZ=Math.min(...corners.map(p=>p[1]));dst.maxZ=Math.max(...corners.map(p=>p[1]));dst.plantSpots.splice(0,dst.plantSpots.length,...src.plantSpots.map(p=>{const[x,z]=xy(p.x,p.z,shape.scale,shape.turn);return new THREE.Vector3(x,0,z)}));}
  const r=26*shape.scale;Object.assign(MAP_BOUNDS,{minX:-r,maxX:r,minZ:-r,maxZ:r});
  if(!shape.b){SITE_A.minX=1e4;SITE_A.maxX=1e4;SITE_A.minZ=1e4;SITE_A.maxZ=1e4;}
  if(id!=='dust'){
    const l=rankedLayout(ACTIVE_MAP); MAP_BOXES.splice(0,MAP_BOXES.length,...l.boxes);
    WAYPOINTS.splice(0,WAYPOINTS.length,...l.nodes); for(const k of Object.keys(WAYPOINT_MAP))delete WAYPOINT_MAP[k];Object.assign(WAYPOINT_MAP,Object.fromEntries(WAYPOINTS.map(w=>[w.id,w])));
    for(const t of ['ct','t'])SPAWNS[t].splice(0,SPAWNS[t].length,...l.spawns[t]); Object.assign(MAP_BOUNDS,{minX:-l.R,maxX:l.R,minZ:-l.R,maxZ:l.R});
    const site=(dst,cx,cz,size)=>{dst.center.set(cx,0,cz);dst.minX=cx-size/2;dst.maxX=cx+size/2;dst.minZ=cz-size/2;dst.maxZ=cz+size/2;dst.plantSpots.splice(0,dst.plantSpots.length,new THREE.Vector3(cx,0,cz),new THREE.Vector3(cx-size*.22,0,cz),new THREE.Vector3(cx+size*.22,0,cz));};
    if(l.duel){site(SITE_A,0,0,0);site(SITE_B,0,0,0);}
    else if(l.mini){site(SITE_A,0,0,0);site(SITE_B,-l.R*.55,-l.R*.45,7);}
    else {site(SITE_A,l.mirage?0:-3,-l.R*.62,9);site(SITE_B,l.mirage?14:-18,-l.R*.35,9);}
  }
}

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

export function buildMap(scene, mapId = ACTIVE_MAP) {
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
  const zoneTex = createBombZoneTexture('A');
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

  const bZoneMat = new THREE.MeshBasicMaterial({map:createBombZoneTexture('B'),transparent:true,depthWrite:false});
  const bZone = new THREE.Mesh(new THREE.PlaneGeometry(SITE_B.maxX-SITE_B.minX, SITE_B.maxZ-SITE_B.minZ), bZoneMat);
  bZone.rotation.x = -Math.PI / 2;
  bZone.position.set(SITE_B.center.x, 0.031, SITE_B.center.z);
  mapGroup.add(bZone);
  // B courtyard cover with a clear lane from mid.
  const bw=SITE_B.maxX-SITE_B.minX, bd=SITE_B.maxZ-SITE_B.minZ;
  for (const b of [{x:SITE_B.center.x-bw*.34,y:.7,z:SITE_B.center.z,w:Math.max(.7,bw*.16),h:1.4,d:Math.max(.7,bd*.22)},{x:SITE_B.center.x+bw*.34,y:.7,z:SITE_B.center.z,w:Math.max(.7,bw*.16),h:1.4,d:Math.max(.7,bd*.22)},{x:SITE_B.center.x,y:.6,z:SITE_B.center.z-bd*.36,w:Math.max(.8,bw*.2),h:1.2,d:Math.max(.7,bd*.17)}]) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.d),crateMat); mesh.position.set(b.x,b.y,b.z); mesh.castShadow=true; mesh.userData={surface:'wood'}; mapGroup.add(mesh); shootMeshes.push(mesh);
    colliders.push({minX:b.x-b.w/2,maxX:b.x+b.w/2,minY:0,maxY:b.h,minZ:b.z-b.d/2,maxZ:b.z+b.d/2,kind:'crate'});
  }
  const r=(MAP_BOUNDS.maxX-MAP_BOUNDS.minX)/52;
  const extras=mapId==='mirage' ? [{x:0,z:0,w:7,h:2.8,d:1.2},{x:6,z:1,w:1.3,h:3,d:7},{x:-6,z:1,w:1.3,h:3,d:7}] :
    mapId.includes('mini') ? [{x:0,z:0,w:6,h:2.1,d:1},{x:3.4,z:2,w:1,h:2.4,d:5},{x:-3.4,z:-2,w:1,h:2.4,d:5}] :
    mapId.startsWith('duel') ? [{x:0,z:0,w:3.2,h:1.7,d:1.2},{x:0,z:-3.5,w:1,h:2.2,d:3},{x:0,z:3.5,w:1,h:2.2,d:3}] : [];
  for(const e of extras){const w=e.w*r,d=e.d*r,h=e.h*r,x=e.x*r,z=e.z*r;const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),crateMat);mesh.position.set(x,h/2,z);mesh.castShadow=true;mesh.userData={surface:'wood'};mapGroup.add(mesh);shootMeshes.push(mesh);colliders.push({minX:x-w/2,maxX:x+w/2,minY:0,maxY:h,minZ:z-d/2,maxZ:z+d/2,kind:'crate'});}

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

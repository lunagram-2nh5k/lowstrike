import * as THREE from 'three';
import { TEAMS } from './constants.js';
import { getSkinDef } from './skins.js';

// Shared low-poly faceted material helper (cached to minimize GPU shader/material switches)
const _matCache = new Map();
function flatMat(color, roughness = 0.82, metalness = 0.08) {
  const key = `${color}_${roughness}_${metalness}`;
  if (!_matCache.has(key)) {
    _matCache.set(key, new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      flatShading: true
    }));
  }
  return _matCache.get(key);
}

// Shared operator geometries (reused across all bots & remote players — zero duplicate allocations)
let _opGeos = null;
function getOperatorGeos() {
  if (_opGeos) return _opGeos;
  _opGeos = {
    thigh: new THREE.BoxGeometry(0.22, 0.48, 0.24),
    boot: new THREE.BoxGeometry(0.22, 0.38, 0.28),
    chest: new THREE.BoxGeometry(0.56, 0.64, 0.34),
    vest: new THREE.BoxGeometry(0.6, 0.48, 0.39),
    belt: new THREE.BoxGeometry(0.58, 0.1, 0.36),
    cranium: new THREE.DodecahedronGeometry(0.22, 0),
    mask: new THREE.BoxGeometry(0.36, 0.21, 0.38),
    shades: new THREE.BoxGeometry(0.34, 0.095, 0.12),
    ctHelmet: new THREE.DodecahedronGeometry(0.27, 0),
    goggleFrame: new THREE.BoxGeometry(0.36, 0.12, 0.12),
    goggleLens: new THREE.BoxGeometry(0.30, 0.08, 0.05),
    tHood: new THREE.DodecahedronGeometry(0.255, 0),
    rUpper: new THREE.BoxGeometry(0.18, 0.22, 0.44),
    rGlove: new THREE.BoxGeometry(0.15, 0.16, 0.16),
    lUpper: new THREE.BoxGeometry(0.18, 0.2, 0.54),
    lGlove: new THREE.BoxGeometry(0.15, 0.15, 0.15)
  };
  return _opGeos;
}

/**
 * Builds a low-poly tactical operator matching the LowStrike cover art:
 * - CT: navy faceted helmet w/ goggles, black balaclava, dark sunglasses, navy armor
 * - T: brown/rust hood & balaclava, sunglasses, rust shirt, tan tactical vest
 */
export function createOperatorMesh(teamId = 'ct', includeHitboxTags = true) {
  const team = TEAMS[teamId];
  const root = new THREE.Group();

  const uniformMat = flatMat(team.uniform, 0.86);
  const vestMat = flatMat(team.vest, 0.78);
  const skinMat = flatMat(0xdcb08a, 0.8);
  const maskMat = flatMat(0x1f2126, 0.92);
  const glassMat = flatMat(0x12151a, 0.28, 0.45);
  const helmetMat = flatMat(team.helmet, 0.75);
  const bootMat = flatMat(0x2a2420, 0.9);

  // Legs (articulated pivots at hip, shared geometries)
  const g = getOperatorGeos();
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.82, 0);
  const lThigh = new THREE.Mesh(g.thigh, uniformMat);
  lThigh.position.y = -0.22;
  lThigh.castShadow = true;
  const lBoot = new THREE.Mesh(g.boot, bootMat);
  lBoot.position.set(0, -0.62, 0.03);
  leftLeg.add(lThigh, lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.82, 0);
  const rThigh = new THREE.Mesh(g.thigh, uniformMat);
  rThigh.position.y = -0.22;
  rThigh.castShadow = true;
  const rBoot = new THREE.Mesh(g.boot, bootMat);
  rBoot.position.set(0, -0.62, 0.03);
  rightLeg.add(rThigh, rBoot);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 1.15, 0);
  const chest = new THREE.Mesh(g.chest, uniformMat);
  chest.castShadow = true;
  chest.receiveShadow = true;
  const vest = new THREE.Mesh(g.vest, vestMat);
  vest.position.y = 0.02;
  vest.castShadow = true;
  const belt = new THREE.Mesh(g.belt, bootMat);
  belt.position.y = -0.28;
  torso.add(chest, vest, belt);

  // Head pivot
  const head = new THREE.Group();
  head.position.set(0, 0.54, 0);

  // Faceted low-poly head base
  const cranium = new THREE.Mesh(g.cranium, skinMat);
  cranium.scale.set(0.96, 1.08, 1.0);
  cranium.castShadow = true;
  head.add(cranium);

  // Balaclava lower mask covering chin & nose
  const mask = new THREE.Mesh(g.mask, maskMat);
  mask.position.set(0, -0.09, 0.02);
  head.add(mask);

  // Tactical sunglasses
  const shades = new THREE.Mesh(g.shades, glassMat);
  shades.position.set(0, 0.035, 0.185);
  head.add(shades);

  if (teamId === 'ct') {
    // CT faceted helmet + goggles on brow (matching cover art!)
    const helmet = new THREE.Mesh(g.ctHelmet, helmetMat);
    helmet.scale.set(1.04, 0.85, 1.08);
    helmet.position.set(0, 0.1, -0.01);
    helmet.castShadow = true;
    head.add(helmet);

    const goggleFrame = new THREE.Mesh(g.goggleFrame, flatMat(0x283652));
    goggleFrame.position.set(0, 0.16, 0.2);
    const goggleLens = new THREE.Mesh(g.goggleLens, flatMat(0x18202c, 0.2, 0.6));
    goggleLens.position.set(0, 0.16, 0.255);
    head.add(goggleFrame, goggleLens);
  } else {
    // T brown hood / headwrap matching cover art
    const hood = new THREE.Mesh(g.tHood, helmetMat);
    hood.scale.set(1.0, 0.96, 1.04);
    hood.position.set(0, 0.08, -0.02);
    hood.castShadow = true;
    head.add(hood);
  }

  torso.add(head);

  // Arms holding weapon forward (+Z)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 0.18, 0);
  const rUpper = new THREE.Mesh(g.rUpper, uniformMat);
  rUpper.position.set(0, -0.04, 0.22);
  const rGlove = new THREE.Mesh(g.rGlove, maskMat);
  rGlove.position.set(-0.08, -0.05, 0.44);
  rightArm.add(rUpper, rGlove);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.16, 0);
  const lUpper = new THREE.Mesh(g.lUpper, uniformMat);
  lUpper.position.set(0.14, -0.06, 0.30);
  lUpper.rotation.y = -0.35;
  const lGlove = new THREE.Mesh(g.lGlove, maskMat);
  lGlove.position.set(0.28, -0.06, 0.54);
  leftArm.add(lUpper, lGlove);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0.16, 0.05, 0.48);
  torso.add(rightArm, leftArm, weaponAnchor);

  const gunMesh = createWeaponModel(teamId === 'ct' ? 'm4a1' : 'ak47');
  gunMesh.scale.setScalar(0.95);
  weaponAnchor.add(gunMesh);

  // Muzzle flash sprite on third-person gun
  const muzzle = createMuzzleFlash();
  muzzle.position.set(0, 0.04, 0.72);
  muzzle.visible = false;
  weaponAnchor.add(muzzle);

  root.add(leftLeg, rightLeg, torso);
  // Compact tactical proportions matched to low-poly doorways & corridors (~1.40m)
  root.scale.setScalar(0.72);

  // Tag exact hitboxes for crisp raycasting (head vs body vs legs)
  if (includeHitboxTags) {
    const tagZone = (obj, zone) => {
      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData.hitbox = zone;
          child.userData.operatorRoot = root;
        }
      });
    };
    tagZone(chest, 'body');
    tagZone(vest, 'body');
    tagZone(belt, 'body');
    tagZone(rightArm, 'body');
    tagZone(leftArm, 'body');
    tagZone(leftLeg, 'leg');
    tagZone(rightLeg, 'leg');
    tagZone(head, 'head');
  }

  return {
    root,
    torso,
    head,
    leftLeg,
    rightLeg,
    rightArm,
    leftArm,
    weaponAnchor,
    muzzle,
    setWeapon(weaponId) {
      while (weaponAnchor.children.length > 0) {
        weaponAnchor.remove(weaponAnchor.children[0]);
      }
      const m = createWeaponModel(weaponId);
      m.scale.setScalar(0.95);
      weaponAnchor.add(m);
      weaponAnchor.add(muzzle);
    }
  };
}

export function createWeaponModel(weaponId, skinId = 'default') {
  const g = new THREE.Group();
  const sc = getSkinDef(weaponId, skinId).colors || {};
  const metalDark = flatMat(sc.metalDark ?? 0x23262d, 0.45, 0.65);
  const metalMid = flatMat(sc.metalMid ?? 0x3a404c, 0.4, 0.55);
  const wood = flatMat(sc.wood ?? 0x7c4924, 0.85, 0.05);
  const olive = flatMat(sc.olive ?? 0x4c5d3a, 0.75, 0.2);
  const bombRed = new THREE.MeshBasicMaterial({ color: 0xff2b2b });

  const bRough = sc.bladeRough ?? 0.24;
  const bMetal = sc.bladeMetal ?? 0.88;
  const bladeSteel = flatMat(sc.bladeSteel ?? 0xbcc4cf, bRough, bMetal);
  const bladeEdge = flatMat(sc.bladeEdge ?? 0xe2e8f0, Math.max(0.12, bRough - 0.06), Math.min(0.98, bMetal + 0.05));
  const bladeTip = sc.tipColor ? flatMat(sc.tipColor, Math.max(0.12, bRough - 0.04), Math.min(0.98, bMetal + 0.04)) : bladeEdge;
  const bladeSpine = flatMat(sc.bladeSpine ?? 0x525b68, sc.bladeSpine ? 0.34 : 0.42, 0.76);
  const polymer = flatMat(sc.polymer ?? 0x1f2329, 0.82, 0.12);
  const brass = flatMat(sc.collar ?? 0x9a8862, 0.48, 0.65);

  if (weaponId === 'ak47') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.115, 0.44), metalDark);
    const dustCover = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.032, 0.34), metalMid);
    dustCover.position.set(0, 0.068, -0.02);
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.06), bladeSpine);
    bolt.position.set(0.048, 0.032, 0.06);
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), metalDark);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.056, 0.30);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 6), metalMid);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, 0.38);
    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.055), metalDark);
    muzzleBrake.position.set(0, 0.022, 0.61);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.076, 0.21), wood);
    handguard.position.set(0, 0.0, 0.28);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.105, 0.26), wood);
    stock.position.set(0, -0.026, -0.30);
    stock.rotation.x = 0.12;
    const buttplate = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.112, 0.018), polymer);
    buttplate.position.set(0, -0.042, -0.43);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.19, 0.082), metalDark);
    mag.position.set(0, -0.11, 0.1);
    mag.rotation.x = 0.28;
    const magTip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.086), metalMid);
    magTip.position.set(0, -0.20, 0.125);
    magTip.rotation.x = 0.28;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.064), wood);
    grip.position.set(0, -0.09, -0.11);
    grip.rotation.x = -0.22;
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.028), metalDark);
    sight.position.set(0, 0.062, 0.54);
    g.add(body, dustCover, bolt, gasTube, barrel, muzzleBrake, handguard, stock, buttplate, mag, magTip, grip, sight);
  } else if (weaponId === 'm4a1') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.112, 0.45), metalDark);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 6), polymer);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(0, 0.018, 0.29);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.36, 6), metalMid);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, 0.42);
    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.06, 6), metalDark);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.022, 0.61);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.40), metalMid);
    rail.position.set(0, 0.066, 0.08);
    const carry = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 0.17), metalDark);
    carry.position.set(0, 0.086, -0.02);
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.055, 0.032), metalDark);
    frontPost.position.set(0, 0.064, 0.46);
    const stockTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6), metalMid);
    stockTube.rotation.x = Math.PI / 2;
    stockTube.position.set(0, 0.01, -0.30);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.11, 0.14), polymer);
    stock.position.set(0, -0.02, -0.37);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.16, 0.072), metalMid);
    mag.position.set(0, -0.1, 0.09);
    mag.rotation.x = 0.14;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.12, 0.058), polymer);
    grip.position.set(0, -0.09, -0.10);
    grip.rotation.x = -0.22;
    g.add(body, shroud, barrel, flashHider, rail, carry, frontPost, stockTube, stock, mag, grip);
  } else if (weaponId === 'mp5') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.106, 0.36), metalDark);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.16), polymer);
    handguard.position.set(0, -0.004, 0.22);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 6), metalMid);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.27);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 0.024), metalDark);
    ring.position.set(0, 0.06, 0.31);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.058), metalDark);
    mag.position.set(0, -0.10, 0.08);
    mag.rotation.x = 0.16;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.11, 0.056), polymer);
    grip.position.set(0, -0.085, -0.08);
    grip.rotation.x = -0.2;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.065, 0.2), metalMid);
    stock.position.set(0, 0.012, -0.26);
    g.add(body, handguard, barrel, ring, mag, grip, stock);
  } else if (weaponId === 'awp') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.108, 0.56), olive);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.118, 0.30), olive);
    stock.position.set(0, -0.022, -0.36);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.03, 0.15), polymer);
    cheek.position.set(0, 0.044, -0.34);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.68, 6), metalDark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, 0.54);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.034, 0.07), metalMid);
    brake.position.set(0, 0.03, 0.88);
    const boltHandle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.016, 0.02), bladeSpine);
    boltHandle.position.set(0.052, 0.028, -0.06);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.29, 8), metalDark);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.095, 0.02);
    const scopeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.031, 0.085, 8), metalDark);
    scopeFront.rotation.x = Math.PI / 2;
    scopeFront.position.set(0, 0.095, 0.185);
    const ringF = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.022), metalMid);
    ringF.position.set(0, 0.072, 0.10);
    const ringB = ringF.clone();
    ringB.position.z = -0.06;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 8), flatMat(0x284359, 0.15, 0.9));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.095, 0.228);
    g.add(body, stock, cheek, barrel, brake, boltHandle, scope, scopeFront, ringF, ringB, lens);
  } else if (weaponId === 'deagle') {
    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.072, 0.29),
      flatMat(sc.deagleSlide ?? 0x9aa3b0, sc.deagleRough ?? 0.30, sc.deagleMetal ?? 0.78)
    );
    slide.position.set(0, 0.032, 0.08);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.22), metalDark);
    frame.position.set(0, -0.014, 0.05);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.068), polymer);
    grip.position.set(0, -0.055, -0.03);
    grip.rotation.x = -0.22;
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.022), metalDark);
    frontSight.position.set(0, 0.074, 0.20);
    g.add(slide, frame, grip, frontSight);
  } else if (weaponId === 'usp' || weaponId === 'glock') {
    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(0.046, 0.056, 0.22),
      weaponId === 'usp' ? flatMat(sc.uspSlide ?? 0x4b5361, 0.38, 0.6) : metalDark
    );
    slide.position.set(0, 0.026, 0.06);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.026, 0.19), polymer);
    frame.position.set(0, -0.008, 0.045);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.058), polymer);
    grip.position.set(0, -0.046, -0.02);
    grip.rotation.x = -0.2;
    if (weaponId === 'usp') {
      const silencer = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), metalDark);
      silencer.rotation.x = Math.PI / 2;
      silencer.position.set(0, 0.032, 0.24);
      g.add(silencer);
    }
    g.add(slide, frame, grip);
  } else if (weaponId === 'knife') {
    // CS2-style Tactical M9 Bayonet (clean low-poly silhouette, muted steel + dark polymer)
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.15, 7), polymer);
    handle.rotation.x = Math.PI / 2;
    handle.scale.set(0.76, 1, 1.12);
    handle.position.set(0, 0, -0.01);

    // Subtle handle grip ribs
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.052, 0.009), metalDark);
      rib.position.set(0, 0, -0.01 + i * 0.022);
      g.add(rib);
    }

    // Steel pommel cap
    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.056, 0.022), bladeSpine);
    pommel.position.set(0, 0.002, -0.092);

    // Crossguard with top bayonet barrel ring
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.106, 0.018), metalMid);
    guard.position.set(0, 0.006, 0.07);
    const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 6, 10), metalMid);
    guardRing.position.set(0, 0.062, 0.07);

    // Main sculpted flat blade body
    const bladeMain = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.052, 0.21), bladeSteel);
    bladeMain.position.set(0, 0.012, 0.184);

    // Darker top spine + subtle sawback serration bumps
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.012, 0.19), bladeSpine);
    spine.position.set(0, 0.035, 0.175);
    for (let i = 0; i < 4; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.012), bladeSpine);
      tooth.position.set(0, 0.043, 0.115 + i * 0.024);
      g.add(tooth);
    }

    // Recessed fuller groove along the side of the blade
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.0135, 0.010, 0.13), bladeSpine);
    fuller.position.set(0, 0.016, 0.165);

    // Sharp metallic lower cutting edge bevel
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.205), bladeEdge);
    edge.position.set(0, -0.016, 0.182);

    // Clip-point tapered tip (Extrude-free clean prism)
    const tipShape = new THREE.Shape();
    tipShape.moveTo(0, -0.026);
    tipShape.lineTo(0.088, 0.008);
    tipShape.lineTo(0, 0.028);
    tipShape.closePath();
    const tipGeo = new THREE.ExtrudeGeometry(tipShape, { depth: 0.010, bevelEnabled: false });
    tipGeo.center();
    const tip = new THREE.Mesh(tipGeo, bladeTip);
    tip.rotation.y = -Math.PI / 2;
    tip.position.set(0, 0.012, 0.328);

    // Brass collar detail
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.056, 0.012), brass);
    collar.position.set(0, 0.001, 0.056);

    g.add(handle, pommel, guard, guardRing, collar, bladeMain, spine, fuller, edge, tip);
  } else if (weaponId === 'bomb') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.18), olive);
    const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.09), metalMid);
    keypad.position.set(0, 0.068, 0.01);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.035), bombRed);
    led.position.set(0.075, 0.068, -0.04);
    led.name = 'bombLed';
    const wire = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.02), flatMat(0xd93829));
    wire.position.set(0, 0.065, -0.05);
    g.add(pack, keypad, led, wire);
  }

  return g;
}

export function createMuzzleFlash() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd15c,
    transparent: true,
    opacity: 0.92
  });
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 5), mat);
  cone1.rotation.x = Math.PI / 2;
  const cone2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  g.add(cone1, cone2);
  return g;
}

/**
 * First-person weapon rig mounted inside the camera
 */
export function createViewModel(teamId = 'ct') {
  const team = TEAMS[teamId];
  const root = new THREE.Group();
  const gunHolder = new THREE.Group();
  root.add(gunHolder);

  const sleeveMat = flatMat(team.sleeve, 0.85);
  const gloveMat = flatMat(team.glove, 0.9);

  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.42), sleeveMat);
  rArm.position.set(0.10, -0.14, 0.24);
  rArm.rotation.y = 0.18;
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.11), gloveMat);
  rHand.position.set(0.03, -0.09, 0.02);

  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.46), sleeveMat);
  lArm.position.set(-0.14, -0.14, 0.14);
  lArm.rotation.y = -0.52;
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.10), gloveMat);
  lHand.position.set(-0.02, -0.06, -0.12);

  const muzzle = createMuzzleFlash();
  muzzle.visible = false;

  const modelWrap = new THREE.Group();
  modelWrap.rotation.order = 'YXZ';
  // Rotate model so +Z barrel faces AWAY from camera (-Z in Three.js)
  modelWrap.rotation.y = Math.PI;
  gunHolder.add(rArm, rHand, lArm, lHand, modelWrap, muzzle);

  // Lightweight legendary-skin spark particles (only visible when a legendary skin is equipped)
  const P_COUNT = 18;
  const pPos = new Float32Array(P_COUNT * 3);
  const pVel = new Float32Array(P_COUNT * 3);
  const pLife = new Float32Array(P_COUNT);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xffc45c,
    size: 0.022,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const legendaryPts = new THREE.Points(pGeo, pMat);
  legendaryPts.visible = false;
  let pRangeZ = [0.05, 0.35];
  let pSpanY = 0.045;
  let pSpanX = 0.04;
  let pTime = 0;

  function resetParticle(i) {
    const z0 = pRangeZ[0];
    const z1 = pRangeZ[1];
    pPos[i * 3] = (Math.random() - 0.5) * pSpanX;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * pSpanY;
    pPos[i * 3 + 2] = z0 + Math.random() * (z1 - z0);
    pVel[i * 3] = (Math.random() - 0.5) * 0.035;
    pVel[i * 3 + 1] = 0.04 + Math.random() * 0.075;
    pVel[i * 3 + 2] = (Math.random() - 0.5) * 0.025;
    pLife[i] = 0.45 + Math.random() * 0.75;
  }

  for (let i = 0; i < P_COUNT; i++) resetParticle(i);
  modelWrap.add(legendaryPts);

  root.position.set(0.28, -0.26, -0.44);

  return {
    root,
    gunHolder,
    modelWrap,
    muzzle,
    rArm,
    rHand,
    lArm,
    lHand,
    setWeapon(weaponId, skinId = 'default') {
      while (modelWrap.children.length > 0) {
        modelWrap.remove(modelWrap.children[0]);
      }
      const m = createWeaponModel(weaponId, skinId);
      modelWrap.add(m);
      modelWrap.add(legendaryPts);

      const skinDef = getSkinDef(weaponId, skinId);
      if (skinDef.rarity === 'legendary' && weaponId !== 'bomb') {
        legendaryPts.visible = true;
        pMat.color.setHex(skinDef.particleColor ?? 0xffb340);
        const spans = {
          ak47: [[-0.08, 0.56], 0.075, 0.06],
          m4a1: [[-0.06, 0.56], 0.075, 0.06],
          mp5: [[-0.05, 0.34], 0.065, 0.055],
          awp: [[-0.12, 0.78], 0.085, 0.065],
          deagle: [[-0.02, 0.24], 0.055, 0.045],
          usp: [[-0.02, 0.28], 0.05, 0.04],
          glock: [[-0.02, 0.20], 0.05, 0.04],
          knife: [[0.08, 0.36], 0.055, 0.03]
        };
        const sp = spans[weaponId] || [[0.0, 0.3], 0.06, 0.05];
        pRangeZ = sp[0];
        pSpanY = sp[1];
        pSpanX = sp[2];
        for (let i = 0; i < P_COUNT; i++) resetParticle(i);
        pGeo.attributes.position.needsUpdate = true;
      } else {
        legendaryPts.visible = false;
      }

      // Position muzzle tip per weapon
      const tips = {
        ak47: [0, 0.035, -0.62],
        m4a1: [0, 0.03, -0.62],
        mp5: [0, 0.025, -0.40],
        awp: [0, 0.04, -0.90],
        deagle: [0, 0.045, -0.32],
        usp: [0, 0.04, -0.34],
        glock: [0, 0.04, -0.25],
        knife: [0, 0, -0.3],
        bomb: [0, 0, -0.2]
      };
      const t = tips[weaponId] || [0, 0.03, -0.5];
      muzzle.position.set(t[0], t[1], t[2]);

      const hideLeft = weaponId === 'usp' || weaponId === 'glock' || weaponId === 'deagle' || weaponId === 'knife';
      lArm.visible = !hideLeft;
      lHand.visible = !hideLeft;
      if (weaponId === 'bomb') {
        rArm.position.set(0.10, -0.14, 0.24);
        rArm.rotation.set(0, 0.18, 0);
        rHand.position.set(0.03, -0.09, 0.02);
        rHand.rotation.set(0, 0, 0);
        modelWrap.position.set(-0.08, -0.02, -0.05);
        modelWrap.rotation.set(0.25, Math.PI, 0);
      } else if (weaponId === 'knife') {
        // Firm CS2-style grip: handle center sits dead-center INSIDE the gloved fist
        rHand.position.set(-0.01, -0.05, -0.02);
        rHand.rotation.set(0.32, -0.22, 0.18);
        rArm.position.set(0.068, -0.142, 0.19);
        rArm.rotation.set(-0.36, 0.28, 0.06);
        m.position.set(0, 0, 0.01);
        modelWrap.position.set(-0.01, -0.05, -0.02);
        modelWrap.rotation.set(-0.56, Math.PI + 0.36, 0.24);
      } else {
        rArm.position.set(0.10, -0.14, 0.24);
        rArm.rotation.set(0, 0.18, 0);
        rHand.position.set(0.03, -0.09, 0.02);
        rHand.rotation.set(0, 0, 0);
        modelWrap.position.set(0, 0, 0);
        modelWrap.rotation.set(0, Math.PI, 0);
      }
    },
    setTeam(newTeamId) {
      const nt = TEAMS[newTeamId];
      sleeveMat.color.setHex(nt.sleeve);
      gloveMat.color.setHex(nt.glove);
    },
    updateParticles(dt) {
      if (!legendaryPts.visible) return;
      pTime += dt;
      pMat.opacity = 0.68 + Math.sin(pTime * 4.5) * 0.22;
      for (let i = 0; i < P_COUNT; i++) {
        pLife[i] -= dt;
        if (pLife[i] <= 0) {
          resetParticle(i);
        } else {
          pPos[i * 3] += pVel[i * 3] * dt;
          pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
          pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
        }
      }
      pGeo.attributes.position.needsUpdate = true;
    }
  };
}

export function createNameTagSprite(text, teamId = 'ct') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.fillStyle = 'rgba(10, 15, 24, 0.72)';
  ctx.beginPath();
  ctx.roundRect(24, 10, 208, 44, 12);
  ctx.fill();

  ctx.strokeStyle = teamId === 'ct' ? '#5ea0ff' : '#ff9d3b';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text || 'PLAYER').slice(0, 12), 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.5, 0.375, 1);
  sprite.position.set(0, 2.22, 0);
  sprite.renderOrder = 10;
  return sprite;
}

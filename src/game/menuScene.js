import * as THREE from 'three';
import { createOperatorMesh } from './models.js';
import { createPalmTree } from './mapData.js';
import {
  createSandstoneTexture,
  createGroundTexture,
  createCrateTexture,
  createSiteADecalTexture,
  createSkyTexture
} from './textures.js';

/**
 * Live 3D LowStrike main menu diorama faithfully inspired by the cover artwork:
 * CT (navy helmet & goggles) and T (brown hood & AK-47) back-to-back in front
 * of a sunlit Dust2-style sandstone archway with red "A ←", crates, and palm tree.
 */
export function buildMenuDiorama(scene) {
  const group = new THREE.Group();

  // Sky Dome
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(90, 20, 12),
    new THREE.MeshBasicMaterial({ map: createSkyTexture(), side: THREE.BackSide, fog: false })
  );
  group.add(sky);

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({ map: createGroundTexture(10), roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const wallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneTexture('#d6bc90', '#9f8258', 3, 2),
    roughness: 0.92,
    flatShading: true
  });
  const wallSmallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneTexture('#d6bc90', '#9f8258', 1, 1),
    roughness: 0.92,
    flatShading: true
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: createCrateTexture(),
    roughness: 0.88,
    flatShading: true
  });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x3a2f24, roughness: 0.96 });

  // Backdrop sandstone buildings & archway on the right
  const rightBuilding = new THREE.Mesh(new THREE.BoxGeometry(10, 7.5, 5), wallMat);
  rightBuilding.position.set(5.6, 3.75, -8.5);
  rightBuilding.castShadow = true;
  rightBuilding.receiveShadow = true;
  group.add(rightBuilding);

  // Arch recess
  const archDark = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.5, 12, 1, false, 0, Math.PI), winMat);
  archDark.rotation.z = Math.PI / 2;
  archDark.rotation.y = Math.PI / 2;
  archDark.position.set(5.1, 1.6, -5.95);
  group.add(archDark);
  const archRect = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 0.45), winMat);
  archRect.position.set(5.1, 1.0, -5.95);
  group.add(archRect);

  // Red spray-painted "A ←" right above the arch like the cover art!
  const decalA = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: createSiteADecalTexture(), transparent: true, depthWrite: false })
  );
  decalA.position.set(4.9, 4.9, -5.92);
  group.add(decalA);

  // Left & mid distant towers
  const midTower = new THREE.Mesh(new THREE.BoxGeometry(4.5, 8.2, 4.5), wallSmallMat);
  midTower.position.set(-0.2, 4.1, -13.5);
  group.add(midTower);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(9, 5.5, 4), wallMat);
  leftWall.position.set(-8.5, 2.75, -9.2);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Windows on skyline buildings
  [
    [4.4, 6.2, -5.92],
    [6.6, 6.2, -5.92],
    [-0.2, 6.6, -11.2],
    [-6.6, 4.2, -7.15]
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.0, 0.14), winMat);
    w.position.set(x, y, z);
    group.add(w);
  });

  // Wooden crates near archway
  const cratePositions = [
    [6.4, 0.65, -4.6, 1.3],
    [7.8, 0.65, -4.6, 1.3],
    [7.0, 1.85, -4.6, 1.1],
    [-4.8, 0.65, -5.4, 1.3]
  ];
  cratePositions.forEach(([x, y, z, s]) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat);
    c.position.set(x, y, z);
    c.castShadow = true;
    c.receiveShadow = true;
    group.add(c);
  });

  // Palm tree behind CT on left
  const palm = createPalmTree(1.05);
  palm.position.set(-5.8, 0, -6.5);
  palm.rotation.y = 0.35;
  group.add(palm);

  // Hero Operators back-to-back!
  const ct = createOperatorMesh('ct', false);
  ct.setWeapon('m4a1');
  ct.root.position.set(-0.34, 0, 0.06);
  ct.root.rotation.y = -Math.PI * 0.46;
  ct.head.rotation.y = 0.16;
  group.add(ct.root);

  const t = createOperatorMesh('t', false);
  t.setWeapon('ak47');
  t.root.position.set(0.34, 0, -0.04);
  t.root.rotation.y = Math.PI * 0.48;
  t.head.rotation.y = -0.16;
  group.add(t.root);

  scene.add(group);

  return {
    group,
    ct,
    t,
    palm,
    update(time) {
      // Gentle living breathing & palm breeze
      ct.torso.position.y = 1.15 + Math.sin(time * 1.9) * 0.014;
      t.torso.position.y = 1.15 + Math.sin(time * 1.9 + 1.1) * 0.014;
      ct.head.rotation.y = 0.14 + Math.sin(time * 0.8) * 0.07;
      t.head.rotation.y = -0.14 + Math.sin(time * 0.75 + 2) * 0.07;
      palm.rotation.z = Math.sin(time * 1.1) * 0.018;
    },
    dispose() {
      scene.remove(group);
    }
  };
}

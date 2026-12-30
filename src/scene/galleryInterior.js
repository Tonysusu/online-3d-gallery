import * as THREE from 'three';
import {
  createPlasterWallMaterial,
  createParquetFloorMaterial,
  createDarkWoodMaterial,
  createCalligraphyPlaqueTexture,
} from './materials.js';

/**
 * Builds the two connected modern National Palace Museum exhibition halls:
 * - Hall 1 「廳一 · 翰墨軒」: Z in [-14.0, 0.0], warm cream limestone walls
 * - Connecting Portal: Z in [-15.2, -14.0], X in [-2.1, 2.1]
 * - Hall 2 「廳二 · 雅韻閣」: Z in [-29.2, -15.2], serene Palace celadon-jade walls
 */
export function buildGalleryInterior(scene) {
  const group = new THREE.Group();
  group.name = 'GalleryInterior';

  const hallW = 15.0; // X in [-7.5, +7.5]
  const hallH = 5.4;

  const floorMat = createParquetFloorMaterial();
  const darkWoodMat = createDarkWoodMaterial('#332015');
  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#5a3826',
    roughness: 0.55,
    metalness: 0.05,
  });
  const trackMetalMat = new THREE.MeshStandardMaterial({
    color: '#222224',
    roughness: 0.42,
    metalness: 0.65,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: '#efeae0',
    roughness: 0.92,
  });
  const skylightGlowMat = new THREE.MeshBasicMaterial({
    color: '#fff8ea',
  });
  const celadonMat = new THREE.MeshStandardMaterial({
    color: '#8fb2a4',
    roughness: 0.22,
    metalness: 0.12,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#cda65a',
    roughness: 0.35,
    metalness: 0.65,
  });

  // Hall 1 warm limestone plaster vs Hall 2 muted Palace celadon-jade plaster
  const hall1WallMat = createPlasterWallMaterial('#e4dccd', '#f1ebe0', '#c8bdaa', 3);
  const hall2WallMat = createPlasterWallMaterial('#314440', '#415954', '#1f2c29', 3);

  // 1. Continuous Walkable Floor (clickable target for floor-click navigation)
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(hallW, 29.4), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, -14.65);
  floorMesh.name = 'WalkableFloor';
  group.add(floorMesh);

  // Helper to add a wall with dark walnut baseboard & crown molding
  function addTrimmedWall(w, h, pos, rotY, wallMat) {
    const wallGroup = new THREE.Group();
    wallGroup.position.copy(pos);
    wallGroup.rotation.y = rotY;

    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    plane.position.y = h / 2;
    wallGroup.add(plane);

    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 0.05), darkWoodMat);
    baseboard.position.set(0, 0.11, 0.025);
    wallGroup.add(baseboard);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.08), darkWoodMat);
    crown.position.set(0, h - 0.09, 0.04);
    wallGroup.add(crown);

    group.add(wallGroup);
  }

  // ---- HALL 1 WALLS (Z from 0.0 to -14.0) ----
  // West wall (X = -7.5, facing +X)
  addTrimmedWall(14.0, hallH, new THREE.Vector3(-7.5, 0, -7.0), Math.PI / 2, hall1WallMat);
  // East wall (X = +7.5, facing -X)
  addTrimmedWall(14.0, hallH, new THREE.Vector3(7.5, 0, -7.0), -Math.PI / 2, hall1WallMat);

  // Hall 1 South wall (Z = 0.0, facing -Z, flanking the entrance doorway X in [-1.3, +1.3])
  addTrimmedWall(6.2, hallH, new THREE.Vector3(-4.4, 0, 0.0), Math.PI, hall1WallMat);
  addTrimmedWall(6.2, hallH, new THREE.Vector3(4.4, 0, 0.0), Math.PI, hall1WallMat);
  // Upper strip over entrance door inside Hall 1
  const southLintel = new THREE.Mesh(new THREE.PlaneGeometry(2.6, hallH - 3.2), hall1WallMat);
  southLintel.position.set(0, 3.2 + (hallH - 3.2) / 2, -0.01);
  southLintel.rotation.y = Math.PI;
  group.add(southLintel);

  // Hall 1 North partition wall (Z = -14.0, facing +Z, portal X in [-2.1, +2.1], H=3.9)
  addTrimmedWall(5.4, hallH, new THREE.Vector3(-4.8, 0, -14.0), 0, hall1WallMat);
  addTrimmedWall(5.4, hallH, new THREE.Vector3(4.8, 0, -14.0), 0, hall1WallMat);
  const hall1PortalLintel = new THREE.Mesh(new THREE.PlaneGeometry(4.2, hallH - 3.9), hall1WallMat);
  hall1PortalLintel.position.set(0, 3.9 + (hallH - 3.9) / 2, -14.0);
  group.add(hall1PortalLintel);

  // ---- CONNECTING PORTAL (Z from -14.0 to -15.2, X in [-2.1, +2.1], H = 3.9) ----
  for (const side of [-1, 1]) {
    const portalWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.9, 1.24), darkWoodMat);
    portalWall.position.set(side * 2.1, 1.95, -14.6);
    group.add(portalWall);
  }
  const portalCeiling = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.18, 1.26), darkWoodMat);
  portalCeiling.position.set(0, 3.92, -14.6);
  group.add(portalCeiling);

  // Hall 2 portal title plaque facing Hall 1 ("雅 韻 閣")
  const portalPlaqueTex = createCalligraphyPlaqueTexture('雅 韻 閣', 'HALL II · SPECIAL EXHIBITION', {
    bg: '#1c2927',
    border: '#cba359',
    textColor: '#f0d89d',
    width: 768,
    height: 220,
  });
  const portalPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.66),
    new THREE.MeshStandardMaterial({ map: portalPlaqueTex, roughness: 0.4 })
  );
  portalPlaque.position.set(0, 4.55, -13.97);
  group.add(portalPlaque);

  // ---- HALL 2 WALLS (Z from -15.2 to -29.2) ----
  // West wall (X = -7.5, facing +X)
  addTrimmedWall(14.0, hallH, new THREE.Vector3(-7.5, 0, -22.2), Math.PI / 2, hall2WallMat);
  // East wall (X = +7.5, facing -X)
  addTrimmedWall(14.0, hallH, new THREE.Vector3(7.5, 0, -22.2), -Math.PI / 2, hall2WallMat);
  // North Grand Focal Wall (Z = -29.2, facing +Z)
  addTrimmedWall(15.0, hallH, new THREE.Vector3(0, 0, -29.2), 0, hall2WallMat);
  // South wall flanking portal (Z = -15.2, facing -Z)
  addTrimmedWall(5.4, hallH, new THREE.Vector3(-4.8, 0, -15.2), Math.PI, hall2WallMat);
  addTrimmedWall(5.4, hallH, new THREE.Vector3(4.8, 0, -15.2), Math.PI, hall2WallMat);
  const hall2PortalLintel = new THREE.Mesh(new THREE.PlaneGeometry(4.2, hallH - 3.9), hall2WallMat);
  hall2PortalLintel.position.set(0, 3.9 + (hallH - 3.9) / 2, -15.2);
  hall2PortalLintel.rotation.y = Math.PI;
  group.add(hall2PortalLintel);

  // ---- CEILINGS, SKYLIGHTS & TRACK LIGHTING FOR BOTH HALLS ----
  function buildCeilingAndSkylight(zCenter) {
    // Solid ceiling border panels surrounding the central skylight well (6.2m x 7.4m)
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(hallW, 14.0), ceilingMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, hallH, zCenter);
    group.add(ceil);

    // Luminous gridded skylight panel inset just below ceiling plane
    const skyW = 6.2;
    const skyL = 7.6;
    const skylight = new THREE.Mesh(new THREE.PlaneGeometry(skyW, skyL), skylightGlowMat);
    skylight.rotation.x = Math.PI / 2;
    skylight.position.set(0, hallH - 0.03, zCenter);
    group.add(skylight);

    // Dark timber skylight outer frame & wooden lattice ribs (天窗木格柵)
    const frameThick = 0.16;
    const frameH = 0.18;
    const nRail = new THREE.Mesh(new THREE.BoxGeometry(skyW + frameThick * 2, frameH, frameThick), darkWoodMat);
    nRail.position.set(0, hallH - 0.08, zCenter - skyL / 2);
    const sRail = nRail.clone();
    sRail.position.z = zCenter + skyL / 2;
    const wRail = new THREE.Mesh(new THREE.BoxGeometry(frameThick, frameH, skyL), darkWoodMat);
    wRail.position.set(-skyW / 2, hallH - 0.08, zCenter);
    const eRail = wRail.clone();
    eRail.position.x = skyW / 2;
    group.add(nRail, sRail, wRail, eRail);

    // Inner grid louvers
    for (let i = -1; i <= 1; i++) {
      const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, skyL), darkWoodMat);
      ribZ.position.set(i * 1.55, hallH - 0.07, zCenter);
      group.add(ribZ);
    }
    for (let j = -2; j <= 2; j++) {
      const ribX = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.12, 0.07), darkWoodMat);
      ribX.position.set(0, hallH - 0.07, zCenter + j * 1.52);
      group.add(ribX);
    }

    // Perimeter museum spotlight track rails (軌道燈架)
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 11.4), trackMetalMat);
      rail.position.set(side * 5.85, hallH - 0.35, zCenter);
      group.add(rail);

      // Decorative cylindrical spotlight fixtures along rail
      for (let k = -4.2; k <= 4.2; k += 2.8) {
        const spotHead = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 10), trackMetalMat);
        spotHead.position.set(side * 5.85, hallH - 0.48, zCenter + k);
        spotHead.rotation.z = side * 0.55;
        group.add(spotHead);
      }
    }
  }

  buildCeilingAndSkylight(-7.0);
  buildCeilingAndSkylight(-22.2);

  // ---- MING-STYLE MUSEUM BENCHES ----
  function addMuseumBench(zPos) {
    const bench = new THREE.Group();
    bench.position.set(0, 0, zPos);

    const cushion = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.72), leatherMat);
    cushion.position.y = 0.46;
    bench.add(cushion);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 0.78), darkWoodMat);
    frame.position.y = 0.36;
    bench.add(frame);

    for (const lx of [-1.18, 1.18]) {
      for (const lz of [-0.3, 0.3]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), darkWoodMat);
        leg.position.set(lx, 0.18, lz);
        bench.add(leg);
      }
      const stretcher = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.6), darkWoodMat);
      stretcher.position.set(lx, 0.12, 0);
      bench.add(stretcher);
    }
    group.add(bench);
  }
  addMuseumBench(-7.0);
  addMuseumBench(-22.2);

  // ---- CELADON BAMBOO PLANTERS IN CORNERS ----
  function addBambooPlanter(x, z) {
    const potGroup = new THREE.Group();
    potGroup.position.set(x, 0, z);

    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 16), darkWoodMat);
    stand.position.y = 0.08;
    potGroup.add(stand);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.62, 18), celadonMat);
    pot.position.y = 0.46;
    potGroup.add(pot);

    const stalkMat = new THREE.MeshStandardMaterial({ color: '#4c6d42', roughness: 0.65 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#3b5c36', roughness: 0.75 });
    const offsets = [
      [-0.08, 1.85, 0.05, 0.04],
      [0.09, 2.15, -0.06, -0.05],
      [0.01, 1.58, 0.08, 0.06],
    ];
    for (const [ox, h, oz, tilt] of offsets) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, h, 8), stalkMat);
      stalk.position.set(ox, 0.65 + h / 2, oz);
      stalk.rotation.z = tilt;
      potGroup.add(stalk);

      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), leafMat);
      foliage.scale.set(1.2, 0.55, 1.0);
      foliage.position.set(ox + tilt * 1.4, 0.65 + h, oz);
      potGroup.add(foliage);
    }

    group.add(potGroup);
  }
  addBambooPlanter(-6.5, -13.1);
  addBambooPlanter(6.5, -13.1);
  addBambooPlanter(-6.5, -28.3);
  addBambooPlanter(6.5, -28.3);

  // ---- HALL 2 GRAND NORTH END FOCAL FEATURE (X=0, Z=-29.0, right down the central sightline!) ----
  const focalGroup = new THREE.Group();
  focalGroup.position.set(0, 0, -29.05);

  // Vertical dark-walnut architectural screen panel behind the plinth
  const screenBack = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.85, 0.12), darkWoodMat);
  screenBack.position.set(0, 2.0, 0.02);
  focalGroup.add(screenBack);

  const focalPlaqueTex = createCalligraphyPlaqueTexture('翰 墨 雅 韻', '典藏畫作與書法特展', {
    bg: '#23322f',
    border: '#d3ad62',
    textColor: '#f1d99c',
    width: 640,
    height: 360,
  });
  const focalPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.06),
    new THREE.MeshStandardMaterial({ map: focalPlaqueTex, roughness: 0.42 })
  );
  focalPlaque.position.set(0, 2.85, 0.09);
  focalGroup.add(focalPlaque);

  // Ming plinth & celadon vase centerpiece
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.96, 0.62), darkWoodMat);
  plinth.position.set(0, 0.48, 0.46);
  focalGroup.add(plinth);

  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.68), goldMat);
  plinthTrim.position.set(0, 0.97, 0.46);
  focalGroup.add(plinthTrim);

  // Celadon porcelain vase (青瓷長頸瓶)
  const vaseBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), celadonMat);
  vaseBody.scale.set(1, 1.25, 1);
  vaseBody.position.set(0, 1.26, 0.46);
  focalGroup.add(vaseBody);

  const vaseNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.34, 16), celadonMat);
  vaseNeck.position.set(0, 1.62, 0.46);
  focalGroup.add(vaseNeck);

  // Subtle decorative blossom branch
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.58, 6), darkWoodMat);
  branch.position.set(0.08, 1.96, 0.46);
  branch.rotation.z = -0.35;
  focalGroup.add(branch);

  group.add(focalGroup);

  // ---- BALANCED MUSEUM INTERIOR LIGHTING (mobile-safe, zero heavy shadow maps!) ----
  const hall1Key = new THREE.PointLight('#fff4df', 26, 22, 1.35);
  hall1Key.position.set(0, 4.75, -7.0);
  group.add(hall1Key);

  const hall1Front = new THREE.PointLight('#ffebd0', 14, 16, 1.5);
  hall1Front.position.set(0, 4.5, -2.2);
  group.add(hall1Front);

  const hall1Back = new THREE.PointLight('#fff0d8', 14, 16, 1.5);
  hall1Back.position.set(0, 4.5, -12.0);
  group.add(hall1Back);

  const hall2Key = new THREE.PointLight('#fff3dc', 28, 22, 1.35);
  hall2Key.position.set(0, 4.75, -22.2);
  group.add(hall2Key);

  const hall2North = new THREE.PointLight('#ffebd0', 18, 16, 1.45);
  hall2North.position.set(0, 4.5, -27.2);
  group.add(hall2North);

  const hall2South = new THREE.PointLight('#fff0d8', 12, 15, 1.5);
  hall2South.position.set(0, 4.5, -17.2);
  group.add(hall2South);

  scene.add(group);

  // Walkable bounding polygons for collision clamping
  const walkableZones = [
    // Hall 1 interior
    { minX: -6.35, maxX: 6.35, minZ: -13.1, maxZ: -1.0 },
    // Connecting doorway corridor
    { minX: -1.45, maxX: 1.45, minZ: -15.8, maxZ: -12.8 },
    // Hall 2 interior
    { minX: -6.35, maxX: 6.35, minZ: -27.7, maxZ: -16.1 },
  ];

  return {
    group,
    floorMesh,
    walkableZones,
  };
}

import * as THREE from 'three';
import {
  createGlazedTileMaterial,
  createFriezeTexture,
  createForecourtStoneMaterial,
  createMarbleMaterial,
  createDarkWoodMaterial,
  createCalligraphyPlaqueTexture,
} from './materials.js';

/**
 * Builds the stationary National Palace Museum (故宮意象) exterior entrance facade,
 * marble steps & balustrades, twin palace lanterns, twilight mountain backdrop,
 * and animated double wooden lattice entrance doors opening straight into Hall 1.
 */
export function buildPalaceExterior(scene) {
  const group = new THREE.Group();
  group.name = 'PalaceExterior';

  const tileMat = createGlazedTileMaterial();
  const marbleMat = createMarbleMaterial();
  const forecourtMat = createForecourtStoneMaterial();
  const darkWoodMat = createDarkWoodMaterial('#2e1a12');
  const palaceWallMat = new THREE.MeshStandardMaterial({
    color: '#ede6d6',
    roughness: 0.78,
    metalness: 0.02,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#8e241c',
    roughness: 0.34,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#d4ae60',
    roughness: 0.32,
    metalness: 0.65,
  });
  const friezeMat = new THREE.MeshStandardMaterial({
    map: createFriezeTexture(),
    roughness: 0.55,
    metalness: 0.1,
  });

  // 1. Forecourt plaza (雨後微光花崗石廣場)
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), forecourtMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, -0.62, 15.0);
  group.add(plaza);

  // Raised Palace Museum stone terrace (漢白玉台基)
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.64, 4.4), marbleMat);
  terrace.position.set(0, -0.32, 2.2);
  group.add(terrace);

  // Grand central marble steps (3 wide steps from plaza Y=-0.62 up to terrace Y=0.0)
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(6.2 + i * 0.4, 0.21, 0.52),
      marbleMat
    );
    step.position.set(0, -0.105 - i * 0.205, 4.65 + i * 0.5);
    group.add(step);
  }

  // Carved marble balustrades along left & right terrace edge (漢白玉石欄杆)
  function addBalustradeRun(xStart, xEnd, zPos) {
    const len = Math.abs(xEnd - xStart);
    const midX = (xStart + xEnd) / 2;

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.18), marbleMat);
    topRail.position.set(midX, 0.86, zPos);
    group.add(topRail);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(len - 0.2, 0.62, 0.1), marbleMat);
    panel.position.set(midX, 0.46, zPos);
    group.add(panel);

    const posts = Math.max(2, Math.round(len / 1.8));
    for (let i = 0; i <= posts; i++) {
      const px = xStart + (xEnd - xStart) * (i / posts);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.02, 0.18), marbleMat);
      post.position.set(px, 0.51, zPos);
      group.add(post);

      // Traditional lotus finial cap (望柱頭)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), marbleMat);
      cap.position.set(px, 1.08, zPos);
      group.add(cap);
    }
  }
  addBalustradeRun(-10.6, -3.2, 4.28);
  addBalustradeRun(3.2, 10.6, 4.28);

  // Flanked stair cheek walls (階梯丹陛護欄)
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 1.9), marbleMat);
    cheek.position.set(side * 3.3, -0.1, 5.15);
    cheek.rotation.x = 0.24;
    group.add(cheek);

    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.02, 0.28), marbleMat);
    frontPost.position.set(side * 3.3, -0.12, 6.08);
    group.add(frontPost);
    const frontCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), marbleMat);
    frontCap.position.set(side * 3.3, 0.45, 6.08);
    group.add(frontCap);
  }

  // 2. Main Palace Facade Walls (flanking the central doorway Z = 0.25)
  // Left facade wall
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(7.8, 5.4, 0.55), palaceWallMat);
  leftWall.position.set(-5.2, 2.7, 0.28);
  group.add(leftWall);

  // Right facade wall
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(7.8, 5.4, 0.55), palaceWallMat);
  rightWall.position.set(5.2, 2.7, 0.28);
  group.add(rightWall);

  // Upper lintel wall above doorway (doorway is X in [-1.3, 1.3], Y in [0, 3.2])
  const upperDoorWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 0.55), palaceWallMat);
  upperDoorWall.position.set(0, 4.3, 0.28);
  group.add(upperDoorWall);

  // Palace-style tall decorative lattice display windows on left & right facade wings
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: '#ffe3b0',
    emissive: '#d69745',
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.1,
  });
  for (const wx of [-5.2, 5.2]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.7, 0.14), darkWoodMat);
    winFrame.position.set(wx, 2.2, 0.58);
    group.add(winFrame);

    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 2.46), warmGlassMat);
    winPane.position.set(wx, 2.2, 0.66);
    group.add(winPane);

    // Traditional vertical & horizontal lattice mullions (窗欞)
    for (let i = -2; i <= 2; i++) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.48, 0.04), darkWoodMat);
      vBar.position.set(wx + i * 0.44, 2.2, 0.68);
      group.add(vBar);
    }
    for (let j = -1; j <= 1; j++) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.045, 0.04), darkWoodMat);
      hBar.position.set(wx, 2.2 + j * 0.62, 0.68);
      group.add(hBar);
    }
  }

  // 3. Vermilion Palace Columns along the veranda (朱紅宮柱 + 漢白玉柱礎)
  const colPositions = [-8.4, -5.6, -2.2, 2.2, 5.6, 8.4];
  for (const cx of colPositions) {
    // Stone plinth base (柱礎)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.28, 16), marbleMat);
    plinth.position.set(cx, 0.14, 2.35);
    group.add(plinth);

    // Vermilion round pillar
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 4.95, 18), pillarMat);
    pillar.position.set(cx, 2.75, 2.35);
    group.add(pillar);

    // Gilt collar ring
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 18), goldMat);
    collar.position.set(cx, 5.05, 2.35);
    group.add(collar);
  }

  // Decorative Dougong Frieze Beam across columns (青綠彩繪額枋)
  const friezeBeam = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.68, 0.56), friezeMat);
  friezeBeam.position.set(0, 5.38, 2.35);
  group.add(friezeBeam);

  // Portico soffit ceiling (廊下藻井天花)
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.18, 2.4), darkWoodMat);
  soffit.position.set(0, 5.32, 1.3);
  group.add(soffit);

  // 4. Iconic Two-Tier Emerald Glazed Roof (故宮翠綠琉璃重簷廡殿頂)
  function buildRoofTier(width, depth, height, yPos, zPos) {
    const tier = new THREE.Group();
    tier.position.set(0, yPos, zPos);

    // Main sloping front & side pitched roof body (trapezoidal hip roof)
    const topW = width * 0.62;
    const topD = depth * 0.34;
    const hw = width / 2;
    const hd = depth / 2;
    const tw = topW / 2;
    const td = topD / 2;

    const vertices = new Float32Array([
      // Front face (two triangles)
      -hw, 0, hd,   hw, 0, hd,    tw, height, td,
      -hw, 0, hd,   tw, height, td,  -tw, height, td,
      // Back face
       hw, 0, -hd, -hw, 0, -hd,  -tw, height, -td,
       hw, 0, -hd, -tw, height, -td,  tw, height, -td,
      // Left hip
      -hw, 0, -hd, -hw, 0, hd,   -tw, height, td,
      -hw, 0, -hd, -tw, height, td,  -tw, height, -td,
      // Right hip
       hw, 0, hd,   hw, 0, -hd,   tw, height, -td,
       hw, 0, hd,   tw, height, -td,  tw, height, td,
      // Top ridge cap
      -tw, height, td,  tw, height, td,  tw, height, -td,
      -tw, height, td,  tw, height, -td, -tw, height, -td,
    ]);
    const uvs = new Float32Array([
      0, 0, 1, 0, 0.82, 1,   0, 0, 0.82, 1, 0.18, 1,
      0, 0, 1, 0, 0.82, 1,   0, 0, 0.82, 1, 0.18, 1,
      0, 0, 1, 0, 0.7, 1,    0, 0, 0.7, 1, 0.3, 1,
      0, 0, 1, 0, 0.7, 1,    0, 0, 0.7, 1, 0.3, 1,
      0, 0, 1, 0, 1, 1,      0, 0, 1, 1, 0, 1,
    ]);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.computeVertexNormals();

    const roofMesh = new THREE.Mesh(geom, tileMat);
    tier.add(roofMesh);

    // Upturned flying eave tips (飛簷翹角) on front corners
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.55), tileMat);
      wing.position.set(side * (hw + 0.32), 0.16, hd + 0.12);
      wing.rotation.z = side * 0.28;
      wing.rotation.y = -side * 0.14;
      tier.add(wing);

      const goldTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), goldMat);
      goldTip.position.set(side * (hw + 0.82), 0.36, hd + 0.22);
      goldTip.rotation.z = -side * 0.55;
      tier.add(goldTip);
    }

    // Golden main ridge beam + end finials (正脊與鴟吻)
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.25, 0.22, 0.22), goldMat);
    ridge.position.set(0, height + 0.08, 0);
    tier.add(ridge);

    for (const side of [-1, 1]) {
      const finial = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.22), goldMat);
      finial.position.set(side * (tw + 0.06), height + 0.3, 0);
      tier.add(finial);
    }

    // Under-eave warm wooden fascia trim
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.16, depth - 0.1), darkWoodMat);
    fascia.position.set(0, -0.07, 0);
    tier.add(fascia);

    return tier;
  }

  // Lower Palace roof tier
  group.add(buildRoofTier(21.4, 5.8, 1.85, 5.65, 1.2));

  // Upper Pavilion Clerestory Box + Upper Palace Roof Tier (故宮重簷上層)
  const upperPavilion = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.65, 3.8), palaceWallMat);
  upperPavilion.position.set(0, 7.6, 0.5);
  group.add(upperPavilion);

  const upperFrieze = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.48, 4.0), friezeMat);
  upperFrieze.position.set(0, 8.35, 0.5);
  group.add(upperFrieze);

  group.add(buildRoofTier(16.6, 5.2, 2.05, 8.55, 0.5));

  // 5. Traditional Plaque above the Main Portico (「翰墨雅韻」金字匾額)
  const plaqueTex = createCalligraphyPlaqueTexture('翰 墨 雅 韻', 'ONLINE PALACE GALLERY', {
    bg: '#152534',
    border: '#d3ad62',
    textColor: '#f2d99b',
  });
  const plaqueBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.16, 0.14),
    [
      goldMat, goldMat, goldMat, goldMat,
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35, metalness: 0.15 }),
      darkWoodMat,
    ]
  );
  plaqueBody.position.set(0, 4.48, 2.66);
  plaqueBody.rotation.x = 0.08; // Slight downward tilt like real palace plaques
  group.add(plaqueBody);

  // 6. Animated Wooden Lattice Double Entrance Doors (可推開的雕花木門)
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.22, 0.62), darkWoodMat);
  doorFrameTop.position.set(0, 3.28, 0.28);
  group.add(doorFrameTop);

  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.3, 0.62), darkWoodMat);
    jamb.position.set(side * 1.38, 1.65, 0.28);
    group.add(jamb);
  }

  function createDoorLeaf(side) {
    // Pivot sits at outer edge so door swings cleanly inward into Hall 1
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.29, 0, 0.22);

    const leafW = 1.27;
    const leafH = 3.16;
    const offsetX = -side * (leafW / 2);

    // Lower solid teak panel
    const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW, 1.18, 0.09), darkWoodMat);
    lowerPanel.position.set(offsetX, 0.59, 0);
    pivot.add(lowerPanel);

    // Upper frame stiles & warm semi-translucent glass revealing lit interior
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#fff0d2',
      emissive: '#e0a95b',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.52,
      roughness: 0.15,
    });
    const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.18, 1.78, 0.03), glassMat);
    upperGlass.position.set(offsetX, 2.15, 0);
    pivot.add(upperGlass);

    // Outer wood stiles around upper glass
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.12, 0.09), darkWoodMat);
    topRail.position.set(offsetX, leafH - 0.06, 0);
    pivot.add(topRail);

    for (const sx of [-leafW / 2 + 0.06, leafW / 2 - 0.06]) {
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.12, leafH, 0.09), darkWoodMat);
      stile.position.set(offsetX + sx, leafH / 2, 0);
      pivot.add(stile);
    }

    // Traditional wooden lattice bars inside upper door window
    for (let i = -1; i <= 1; i++) {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.82, 0.05), darkWoodMat);
      v.position.set(offsetX + i * 0.34, 2.15, 0);
      pivot.add(v);
    }
    for (let j = -1; j <= 1; j++) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.16, 0.04, 0.05), darkWoodMat);
      h.position.set(offsetX, 2.15 + j * 0.48, 0);
      pivot.add(h);
    }

    // Brass traditional door handle & knocker ring (銅門環)
    const handlePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), goldMat);
    handlePlate.rotation.x = Math.PI / 2;
    handlePlate.position.set(offsetX - side * 0.46, 1.38, 0.06);
    pivot.add(handlePlate);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 20), goldMat);
    ring.position.set(offsetX - side * 0.46, 1.34, 0.085);
    pivot.add(ring);

    return pivot;
  }

  const leftDoorPivot = createDoorLeaf(-1);
  const rightDoorPivot = createDoorLeaf(1);
  group.add(leftDoorPivot, rightDoorPivot);

  // 7. Twin Hanging Palace Lanterns + Stone Courtyard Planters (宮燈與松柏盆景)
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffefc4',
    emissive: '#ffb84d',
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });

  for (const side of [-1, 1]) {
    const lx = side * 1.72;
    const lz = 2.68;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.82, 6), goldMat);
    cord.position.set(lx, 4.72, lz);
    group.add(cord);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.56, 6), lanternGlowMat);
    body.position.set(lx, 4.08, lz);
    group.add(body);

    const capTop = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.18, 6), darkWoodMat);
    capTop.position.set(lx, 4.44, lz);
    group.add(capTop);

    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.08, 6), darkWoodMat);
    capBot.position.set(lx, 3.78, lz);
    group.add(capBot);

    const lanternLight = new THREE.PointLight('#ffbe6b', 5.2, 13, 1.5);
    lanternLight.position.set(lx, 3.85, lz + 0.35);
    group.add(lanternLight);

    // Terrace stone planters with sculpted evergreen shrubs
    const pot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 0.76), marbleMat);
    pot.position.set(side * 3.85, 0.32, 3.35);
    group.add(pot);

    const foliageMat = new THREE.MeshStandardMaterial({ color: '#274934', roughness: 0.82 });
    const bush1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), foliageMat);
    bush1.position.set(side * 3.85, 0.92, 3.35);
    group.add(bush1);
    const bush2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 1), foliageMat);
    bush2.position.set(side * 3.85, 1.32, 3.35);
    group.add(bush2);
  }

  // Warm facade architectural uplights (建築洗牆暖光)
  const facadeWash = new THREE.DirectionalLight('#ffcf91', 1.55);
  facadeWash.position.set(6, 10, 16);
  group.add(facadeWash);

  const stepGlow = new THREE.PointLight('#ffd89c', 5.0, 14, 1.5);
  stepGlow.position.set(0, 2.4, 6.2);
  group.add(stepGlow);

  const skyFill = new THREE.HemisphereLight('#8ca7cc', '#382c22', 0.9);
  group.add(skyFill);

  // 8. Distant Waishuangxi Mountain Silhouettes safely behind the entire 30m museum (z < -48)
  const mountainMat = new THREE.MeshBasicMaterial({ color: '#1b2638', fog: false });
  const hills = [
    { x: -34, y: 5.0, z: -64, rx: 24, ry: 12 },
    { x: 34, y: 5.5, z: -66, rx: 26, ry: 13 },
    { x: 0, y: 7.0, z: -78, rx: 32, ry: 16 },
  ];
  for (const h of hills) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(h.rx, h.ry, 7), mountainMat);
    hill.position.set(h.x, h.y, h.z);
    group.add(hill);
  }

  // Side courtyard garden walls framing the scene so camera never sees empty void
  for (const side of [-1, 1]) {
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.2, 16), palaceWallMat);
    wingWall.position.set(side * 11.4, 1.0, 6.0);
    group.add(wingWall);

    const wingCap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 16.2), tileMat);
    wingCap.position.set(side * 11.4, 2.7, 6.0);
    group.add(wingCap);
  }

  scene.add(group);

  // Door open progress helper (0 = closed, 1 = wide open inward)
  function setDoorOpenProgress(t) {
    const clamped = Math.max(0, Math.min(1, t));
    const ease = 1 - Math.pow(1 - clamped, 3);
    const maxAngle = Math.PI * 0.56;
    leftDoorPivot.rotation.y = ease * maxAngle;
    rightDoorPivot.rotation.y = -ease * maxAngle;
  }

  return {
    group,
    setDoorOpenProgress,
  };
}

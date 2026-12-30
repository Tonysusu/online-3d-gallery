import * as THREE from 'three';
import {
  createDarkWoodMaterial,
  createWallSpotlightHaloTexture,
  createMuseumPlacardTexture,
} from './materials.js';

/**
 * Mounts all 20 artworks onto Hall 1 and Hall 2 walls with appropriate
 * traditional or modern museum mounting based on `exhibit.mountType`:
 *  - vertical_scroll: silk brocade backing, top rod, hanging cord, bottom roller + jade endcaps
 *  - horizontal_scroll: silk brocade border + slim dark rosewood museum frame
 *  - wood_frame: solid dark walnut stepped frame + cream museum mat board
 *  - gallery_panel: crisp floating shadow-box museum mount
 */
export function buildArtworkMounts(scene, exhibits) {
  const group = new THREE.Group();
  group.name = 'ArtworkMounts';

  const textureLoader = new THREE.TextureLoader();
  const darkWoodMat = createDarkWoodMaterial('#331f14');
  const ebonyMat = new THREE.MeshStandardMaterial({ color: '#1f1612', roughness: 0.35, metalness: 0.12 });
  const silkMat = new THREE.MeshStandardMaterial({ color: '#ddd3be', roughness: 0.85, metalness: 0.02 });
  const matBoardMat = new THREE.MeshStandardMaterial({ color: '#f3eee2', roughness: 0.9 });
  const jadeEndMat = new THREE.MeshStandardMaterial({ color: '#e4decb', roughness: 0.25, metalness: 0.08 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#c49f58', roughness: 0.36, metalness: 0.6 });
  const shadowBackMat = new THREE.MeshStandardMaterial({ color: '#1d1915', roughness: 0.9 });

  const haloTex = createWallSpotlightHaloTexture();
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const clickableArtworks = [];

  for (const ex of exhibits) {
    const holder = new THREE.Group();
    holder.position.set(ex.position.x, ex.position.y, ex.position.z);
    holder.rotation.y = ex.rotationY;

    const w = ex.widthM;
    const h = ex.heightM;

    // 1. Pre-baked soft spotlight halo projected gently onto the wall behind the piece
    const haloW = Math.max(2.1, w * 1.9);
    const haloH = Math.max(2.6, h * 1.65);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(haloW, haloH), haloMat);
    halo.position.set(0, 0.22, -0.02);
    holder.add(halo);

    // Load wall-optimized WebP texture
    const artTex = textureLoader.load(ex.wallImage);
    artTex.colorSpace = THREE.SRGBColorSpace;
    artTex.anisotropy = 4;

    const artMat = new THREE.MeshStandardMaterial({
      map: artTex,
      roughness: 0.68,
      metalness: 0.02,
    });

    let artSurfaceZ = 0.04;
    let outerHalfW = w / 2;
    let outerHalfH = h / 2;

    if (ex.mountType === 'vertical_scroll') {
      // Silk brocade mounting backing (綾邊裱褙: slightly wider sides, taller top & bottom heaven/earth margins)
      const silkW = w + 0.16;
      const silkH = h + 0.34;
      outerHalfW = silkW / 2;
      outerHalfH = silkH / 2;

      const silkBacking = new THREE.Mesh(new THREE.BoxGeometry(silkW, silkH, 0.022), silkMat);
      silkBacking.position.set(0, 0, 0.014);
      holder.add(silkBacking);

      // Subtle inner gold-ochre silk pinstripe border around the paper
      const innerBorder = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.03, h + 0.03), goldTrimMat);
      innerBorder.position.set(0, 0.02, 0.027);
      holder.add(innerBorder);

      // Top rod (天桿) & hanging cord (掛繩)
      const topRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, silkW + 0.04, 12), ebonyMat);
      topRod.rotation.z = Math.PI / 2;
      topRod.position.set(0, silkH / 2 + 0.005, 0.025);
      holder.add(topRod);

      // Hanging brass pin & cord triangle above top rod
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), goldTrimMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(0, silkH / 2 + 0.22, 0.015);
      holder.add(pin);

      for (const side of [-1, 1]) {
        const cordLen = Math.hypot(silkW * 0.32, 0.21);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, cordLen, 6), goldTrimMat);
        cord.position.set(side * (silkW * 0.16), silkH / 2 + 0.11, 0.018);
        cord.rotation.z = side * Math.atan2(silkW * 0.32, 0.21);
        holder.add(cord);
      }

      // Bottom weighted scroll roller (地軸) + ivory/jade end caps (軸頭)
      const botRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, silkW + 0.04, 14), ebonyMat);
      botRoller.rotation.z = Math.PI / 2;
      botRoller.position.set(0, -silkH / 2 - 0.01, 0.032);
      holder.add(botRoller);

      for (const side of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.065, 14), jadeEndMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(side * (silkW / 2 + 0.05), -silkH / 2 - 0.01, 0.032);
        holder.add(cap);
      }

      artSurfaceZ = 0.031;
    } else if (ex.mountType === 'horizontal_scroll') {
      // Silk brocade border + slim dark rosewood museum frame
      const framePadX = 0.16;
      const framePadY = 0.14;
      const totalW = w + framePadX * 2;
      const totalH = h + framePadY * 2;
      outerHalfW = totalW / 2;
      outerHalfH = totalH / 2;

      const backBox = new THREE.Mesh(new THREE.BoxGeometry(totalW, totalH, 0.036), darkWoodMat);
      backBox.position.set(0, 0, 0.018);
      holder.add(backBox);

      const silkInset = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.18, h + 0.14), silkMat);
      silkInset.position.set(0, 0, 0.038);
      holder.add(silkInset);

      const goldLine = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.03, h + 0.03), goldTrimMat);
      goldLine.position.set(0, 0, 0.04);
      holder.add(goldLine);

      artSurfaceZ = 0.043;
    } else if (ex.mountType === 'wood_frame') {
      // Stepped solid dark walnut frame + cream museum mat board
      const matW = w + 0.16;
      const matH = h + 0.16;
      const borderT = 0.075;
      const totalW = matW + borderT * 2;
      const totalH = matH + borderT * 2;
      outerHalfW = totalW / 2;
      outerHalfH = totalH / 2;

      const matBoard = new THREE.Mesh(new THREE.BoxGeometry(matW, matH, 0.03), matBoardMat);
      matBoard.position.set(0, 0, 0.018);
      holder.add(matBoard);

      // 4 perimeter wood frame rails (raised lip around mat)
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(totalW, borderT, 0.068), darkWoodMat);
      topBar.position.set(0, matH / 2 + borderT / 2, 0.034);
      const botBar = topBar.clone();
      botBar.position.y = -(matH / 2 + borderT / 2);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(borderT, matH, 0.068), darkWoodMat);
      leftBar.position.set(-(matW / 2 + borderT / 2), 0, 0.034);
      const rightBar = leftBar.clone();
      rightBar.position.x = matW / 2 + borderT / 2;
      holder.add(topBar, botBar, leftBar, rightBar);

      artSurfaceZ = 0.036;
    } else {
      // gallery_panel: floating shadow-box minimalist museum panel (ideal for square doufang)
      const pad = 0.08;
      outerHalfW = (w + pad * 2) / 2;
      outerHalfH = (h + pad * 2) / 2;

      const shadowSpacer = new THREE.Mesh(new THREE.BoxGeometry(w + pad * 1.4, h + pad * 1.4, 0.025), shadowBackMat);
      shadowSpacer.position.set(0, 0, 0.012);
      holder.add(shadowSpacer);

      const panelBoard = new THREE.Mesh(new THREE.BoxGeometry(w + pad * 2, h + pad * 2, 0.024), matBoardMat);
      panelBoard.position.set(0, 0, 0.032);
      holder.add(panelBoard);

      artSurfaceZ = 0.046;
    }

    // 2. Clickable Artwork Canvas Surface
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMat);
    artMesh.position.set(0, ex.mountType === 'vertical_scroll' ? 0.02 : 0, artSurfaceZ);
    artMesh.name = `Artwork_${ex.id}`;
    artMesh.userData.exhibit = ex;
    holder.add(artMesh);
    clickableArtworks.push(artMesh);

    // 3. Reserved Museum Wall Placard (作品說明牌預留位：位於右下側)
    const placardTex = createMuseumPlacardTexture(ex);
    const placard = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.014),
      [
        matBoardMat, matBoardMat, matBoardMat, matBoardMat,
        new THREE.MeshStandardMaterial({ map: placardTex, roughness: 0.72 }),
        matBoardMat,
      ]
    );
    placard.position.set(outerHalfW + 0.24, Math.max(-outerHalfH + 0.18, -0.55), 0.012);
    placard.userData.exhibit = ex;
    holder.add(placard);
    clickableArtworks.push(placard);

    group.add(holder);
  }

  scene.add(group);

  return {
    group,
    clickableArtworks,
  };
}

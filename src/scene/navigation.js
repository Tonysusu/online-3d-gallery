import * as THREE from 'three';

/**
 * Unified Desktop + Mobile Camera Navigation Controller
 * Modes:
 *  - 'exterior': stationary vantage facing the Palace facade with gentle look-around drag
 *  - 'entering': animated walk-in glide opening the doors into Hall 1
 *  - 'interior': drag to look, click/tap floor to glide there, WASD/Arrows to walk, teleport API
 */
export function createNavigationController({
  camera,
  domElement,
  scene,
  floorMesh,
  walkableZones,
  clickableArtworks,
  onSelectExhibit,
  onModeChange,
  onHallChange,
  setDoorOpenProgress,
}) {
  const EYE_HEIGHT = 1.68;

  function getExteriorVantage() {
    const isPortrait = window.innerWidth / Math.max(1, window.innerHeight) < 0.85;
    if (isPortrait) {
      return {
        pos: new THREE.Vector3(0, 2.6, 22.8),
        yaw: 0,
        pitch: 0.12,
        fov: 64,
      };
    }
    return {
      pos: new THREE.Vector3(0, 2.45, 16.8),
      yaw: 0,
      pitch: 0.14,
      fov: 54,
    };
  }

  const initialVantage = getExteriorVantage();
  const EXTERIOR_POS = initialVantage.pos.clone();
  const INTERIOR_START = new THREE.Vector3(0, EYE_HEIGHT, -2.5);

  let mode = 'exterior'; // 'exterior' | 'entering' | 'interior'
  let currentHallId = 'exterior';
  let yaw = initialVantage.yaw;
  let pitch = initialVantage.pitch;

  // Smooth walk-to target (from floor click or teleport)
  let moveTarget = null;
  let targetYaw = null;
  let targetPitch = null;

  // Enter-gallery transition timeline
  let enterProgress = 0;
  const ENTER_DURATION = 1.85; // seconds
  const enterStartPos = new THREE.Vector3();

  // Keyboard state
  const keys = new Set();

  // Pointer drag state
  let isDragging = false;
  let activePointerId = null;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragMoved = 0;

  // Raycaster + floor destination ring visual feedback
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const ringGeo = new THREE.RingGeometry(0.18, 0.25, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#e6c57a',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  const stepRing = new THREE.Mesh(ringGeo, ringMat);
  stepRing.rotation.x = -Math.PI / 2;
  stepRing.position.y = 0.025;
  scene.add(stepRing);
  let ringAlpha = 0;

  // Initialize camera at Palace exterior vantage
  camera.fov = initialVantage.fov;
  camera.updateProjectionMatrix();
  camera.position.copy(EXTERIOR_POS);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pitch, yaw, 0);

  // Obstacles (museum benches in center of Hall 1 & Hall 2)
  const benchObstacles = [
    { minX: -1.65, maxX: 1.65, minZ: -7.7, maxZ: -6.3 },
    { minX: -1.65, maxX: 1.65, minZ: -22.9, maxZ: -21.5 },
  ];

  function isPointWalkable(x, z) {
    const insideZone = walkableZones.some(
      (zBox) => x >= zBox.minX && x <= zBox.maxX && z >= zBox.minZ && z <= zBox.maxZ
    );
    if (!insideZone) return false;
    const hitsBench = benchObstacles.some(
      (b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ
    );
    return !hitsBench;
  }

  function clampToWalkable(prevPos, nextX, nextZ) {
    if (isPointWalkable(nextX, nextZ)) {
      return { x: nextX, z: nextZ };
    }
    if (isPointWalkable(nextX, prevPos.z)) {
      return { x: nextX, z: prevPos.z };
    }
    if (isPointWalkable(prevPos.x, nextZ)) {
      return { x: prevPos.x, z: nextZ };
    }
    return { x: prevPos.x, z: prevPos.z };
  }

  function updateHallDetection() {
    const nextHall = mode !== 'interior'
      ? 'exterior'
      : camera.position.z < -14.6
        ? 'hall-2'
        : 'hall-1';
    if (nextHall !== currentHallId) {
      currentHallId = nextHall;
      onHallChange?.(currentHallId);
    }
  }

  function applyResponsiveCamera() {
    if (mode === 'exterior') {
      const v = getExteriorVantage();
      camera.position.copy(v.pos);
      camera.fov = v.fov;
      camera.updateProjectionMatrix();
      yaw = v.yaw;
      pitch = v.pitch;
    } else {
      const isPortrait = window.innerWidth / Math.max(1, window.innerHeight) < 0.85;
      camera.fov = isPortrait ? 62 : 56;
      camera.updateProjectionMatrix();
    }
  }

  function enterGallery() {
    if (mode === 'interior' || mode === 'entering') return;
    mode = 'entering';
    enterProgress = 0;
    enterStartPos.copy(camera.position);
    moveTarget = null;
    targetYaw = null;
    targetPitch = null;
    onModeChange?.('entering');
  }

  function returnToExterior() {
    mode = 'exterior';
    moveTarget = null;
    targetYaw = null;
    targetPitch = null;
    applyResponsiveCamera();
    setDoorOpenProgress(0);
    onModeChange?.('exterior');
    updateHallDetection();
  }

  function teleportTo(x, z, desiredYaw = null, desiredPitch = 0.02) {
    if (mode !== 'interior') {
      mode = 'interior';
      setDoorOpenProgress(1);
      onModeChange?.('interior');
      applyResponsiveCamera();
    }
    camera.position.set(x, EYE_HEIGHT, z);
    moveTarget = null;
    if (desiredYaw !== null) {
      yaw = desiredYaw;
      pitch = desiredPitch;
    }
    targetYaw = null;
    targetPitch = null;
    updateHallDetection();
  }

  function teleportToExhibit(exhibit) {
    // Give generous viewing distance so tall calligraphy scrolls (including top rod & cord) fit completely
    const standDist = Math.max(3.05, exhibit.heightM * 1.65, exhibit.widthM * 1.38);
    const normalX = Math.sin(exhibit.rotationY);
    const normalZ = Math.cos(exhibit.rotationY);
    let tx = exhibit.position.x + normalX * standDist;
    let tz = exhibit.position.z + normalZ * standDist;

    tx = Math.max(-6.1, Math.min(6.1, tx));
    if (!isPointWalkable(tx, tz)) {
      tx = exhibit.position.x + normalX * 2.45;
      tz = exhibit.position.z + normalZ * 2.45;
    }

    const dx = exhibit.position.x - tx;
    const dz = exhibit.position.z - tz;
    const lookYaw = Math.atan2(-dx, -dz);
    const lookPitch = Math.atan2(exhibit.position.y - EYE_HEIGHT, Math.hypot(dx, dz));
    teleportTo(tx, tz, lookYaw, Math.max(-0.08, Math.min(0.16, lookPitch)));
  }

  // ---- POINTER & TOUCH EVENTS ----
  function updateNdc(clientX, clientY) {
    const rect = domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    isDragging = true;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved = 0;
  }

  function onPointerMove(e) {
    if (!isDragging) {
      // Hover cursor hint over clickable artworks in interior mode
      if (mode === 'interior' && !document.body.classList.contains('lightbox-open')) {
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(clickableArtworks, false);
        domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      }
      return;
    }
    if (e.pointerId !== activePointerId) return;

    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved += Math.hypot(dx, dy);

    if (mode === 'entering') return;

    const sensitivity = e.pointerType === 'touch' ? 0.0046 : 0.0032;
    yaw += dx * sensitivity;
    pitch += dy * sensitivity;

    if (mode === 'exterior') {
      // Keep stationary exterior look gently bounded toward the Palace facade
      yaw = Math.max(-0.42, Math.min(0.42, yaw));
      pitch = Math.max(-0.08, Math.min(0.32, pitch));
    } else {
      pitch = Math.max(-0.55, Math.min(0.55, pitch));
      targetYaw = null;
      targetPitch = null;
    }
  }

  function onPointerUp(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;

    // Treat short click/tap as interaction (artwork inspect or floor walk)
    if (dragMoved > 10 || mode !== 'interior') return;

    updateNdc(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, camera);

    // 1. Check artwork click first
    const artHits = raycaster.intersectObjects(clickableArtworks, false);
    if (artHits.length > 0 && artHits[0].distance < 16) {
      const ex = artHits[0].object.userData.exhibit;
      if (ex) {
        onSelectExhibit?.(ex);
        return;
      }
    }

    // 2. Check walkable floor click
    const floorHits = raycaster.intersectObject(floorMesh, false);
    if (floorHits.length > 0) {
      const pt = floorHits[0].point;
      if (isPointWalkable(pt.x, pt.z)) {
        moveTarget = new THREE.Vector3(pt.x, EYE_HEIGHT, pt.z);
        stepRing.position.set(pt.x, 0.025, pt.z);
        ringAlpha = 0.95;
      }
    }
  }

  function onPointerCancel(e) {
    if (e.pointerId === activePointerId) {
      isDragging = false;
      activePointerId = null;
    }
  }

  function onKeyDown(e) {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (document.body.classList.contains('lightbox-open')) return;
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }

  domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ---- FRAME UPDATE ----
  function update(dt) {
    const clampedDt = Math.min(dt, 0.05);

    if (mode === 'entering') {
      enterProgress += clampedDt / ENTER_DURATION;
      const t = Math.min(1, enterProgress);

      // First half opens doors while approaching steps; second half glides through portal into Hall 1
      const doorT = Math.min(1, t * 1.65);
      setDoorOpenProgress(doorT);

      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      camera.position.lerpVectors(enterStartPos, INTERIOR_START, ease);
      camera.position.y = THREE.MathUtils.lerp(enterStartPos.y, EYE_HEIGHT, ease);

      yaw = THREE.MathUtils.lerp(yaw, 0, Math.min(1, clampedDt * 5));
      pitch = THREE.MathUtils.lerp(pitch, 0.02, Math.min(1, clampedDt * 5));
      camera.rotation.set(pitch, yaw, 0);

      if (t >= 1) {
        mode = 'interior';
        applyResponsiveCamera();
        onModeChange?.('interior');
        updateHallDetection();
      }
      return;
    }

    if (mode === 'interior') {
      // Smooth keyboard movement (WASD / Arrow keys)
      let fwd = 0;
      let strafe = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;

      if (fwd !== 0 || strafe !== 0) {
        moveTarget = null;
        const speed = 3.8 * clampedDt;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const moveX = (-sinY * fwd + cosY * strafe) * speed;
        const moveZ = (-cosY * fwd - sinY * strafe) * speed;

        const next = clampToWalkable(
          camera.position,
          camera.position.x + moveX,
          camera.position.z + moveZ
        );
        camera.position.x = next.x;
        camera.position.z = next.z;
        updateHallDetection();
      } else if (moveTarget) {
        const dx = moveTarget.x - camera.position.x;
        const dz = moveTarget.z - camera.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.08) {
          moveTarget = null;
        } else {
          const step = Math.min(dist, 4.4 * clampedDt);
          const next = clampToWalkable(
            camera.position,
            camera.position.x + (dx / dist) * step,
            camera.position.z + (dz / dist) * step
          );
          if (Math.hypot(next.x - camera.position.x, next.z - camera.position.z) < 0.002) {
            moveTarget = null;
          } else {
            camera.position.x = next.x;
            camera.position.z = next.z;
            updateHallDetection();
          }
        }
      }

      // Fade floor click ring gracefully
      if (ringAlpha > 0) {
        ringAlpha = Math.max(0, ringAlpha - clampedDt * 1.1);
        ringMat.opacity = ringAlpha;
        const s = 1 + (1 - ringAlpha) * 0.45;
        stepRing.scale.set(s, s, 1);
      }
    }

    camera.rotation.set(pitch, yaw, 0);
  }

  function getState() {
    return {
      mode,
      hallId: currentHallId,
      x: camera.position.x,
      z: camera.position.z,
      yaw,
    };
  }

  return {
    update,
    enterGallery,
    returnToExterior,
    teleportTo,
    teleportToExhibit,
    onResize: applyResponsiveCamera,
    getState,
  };
}

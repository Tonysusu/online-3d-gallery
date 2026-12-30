import * as THREE from 'three';

export const DEFAULT_NAV_CONFIG = {
  walkSpeed: 3.6,        // WASD / Arrows / Joystick max speed (m/s)
  clickWalkSpeed: 4.5,   // Click-floor auto-walk max speed (m/s)
  lookSensitivity: 1.0,  // Drag-look sensitivity multiplier
  wheelStepSpeed: 1.4,   // Mouse wheel forward/back dolly strength (0 = disabled)
  inertia: 0.72,         // 0 (instant stop) ~ 0.92 (silky glide)
  headBob: true,         // Subtle walking breath bob
  invertDrag: false,     // false = drag-pan (like Street View), true = drag-turn
  joystickMode: 'auto',  // 'auto' | 'on' | 'off'
};

/**
 * Unified Desktop + Mobile Camera Navigation Controller
 * Features:
 *  - Smooth velocity damping (acceleration & deceleration)
 *  - Smooth look damping + toggleable drag direction
 *  - Click/tap floor auto-walk with Hall 1 <-> Hall 2 portal waypoint routing
 *  - Mouse wheel smooth forward/backward dolly
 *  - Virtual joystick input hook for touch devices (or desktop testing)
 *  - Subtle toggleable walking head-bob & live telemetry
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
  const config = { ...DEFAULT_NAV_CONFIG };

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

  // Smoothed vs target look orientation
  let yaw = initialVantage.yaw;
  let pitch = initialVantage.pitch;
  let targetYaw = yaw;
  let targetPitch = pitch;

  // Smoothed horizontal velocity & subtle walking bob
  let velX = 0;
  let velZ = 0;
  let wheelImpulse = 0;
  let bobPhase = 0;
  let bobOffset = 0;
  let currentSpeed = 0;

  // Virtual joystick vector (x: strafe -1..1, y: forward -1..1)
  let joyX = 0;
  let joyY = 0;

  // Click-to-walk waypoint queue (supports automatic routing through Hall 1 <-> Hall 2 portal)
  let moveQueue = [];

  // Enter-gallery transition timeline
  let enterProgress = 0;
  const ENTER_DURATION = 1.85;
  const enterStartPos = new THREE.Vector3();

  // Keyboard state
  const keys = new Set();

  // Pointer drag state (single-pointer guarded for multi-touch safety)
  let isDragging = false;
  let activePointerId = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragMoved = 0;

  // Raycaster + floor destination ring visual feedback
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const ringGeo = new THREE.RingGeometry(0.18, 0.26, 32);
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

  function isUiBlocking() {
    return (
      document.body.classList.contains('lightbox-open') ||
      document.body.classList.contains('drawer-open')
    );
  }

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

  function buildWalkQueue(startX, startZ, goalX, goalZ) {
    const startInHall1 = startZ > -14.6;
    const goalInHall1 = goalZ > -14.6;
    if (startInHall1 !== goalInHall1) {
      // Check if direct line crosses partition wall outside the central portal (|x| <= 1.25)
      const tCross = (-14.6 - startZ) / (goalZ - startZ);
      const xCross = startX + (goalX - startX) * tCross;
      if (Math.abs(xCross) > 1.2) {
        const entryZ = startInHall1 ? -13.1 : -16.1;
        const exitZ = startInHall1 ? -16.1 : -13.1;
        return [
          new THREE.Vector3(0, EYE_HEIGHT, entryZ),
          new THREE.Vector3(0, EYE_HEIGHT, exitZ),
          new THREE.Vector3(goalX, EYE_HEIGHT, goalZ),
        ];
      }
    }
    return [new THREE.Vector3(goalX, EYE_HEIGHT, goalZ)];
  }

  function updateHallDetection() {
    const nextHall =
      mode !== 'interior'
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
      yaw = targetYaw = v.yaw;
      pitch = targetPitch = v.pitch;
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
    moveQueue = [];
    velX = 0;
    velZ = 0;
    wheelImpulse = 0;
    onModeChange?.('entering');
  }

  function returnToExterior() {
    mode = 'exterior';
    moveQueue = [];
    velX = 0;
    velZ = 0;
    wheelImpulse = 0;
    bobOffset = 0;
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
    moveQueue = [];
    velX = 0;
    velZ = 0;
    wheelImpulse = 0;
    bobOffset = 0;
    if (desiredYaw !== null) {
      yaw = targetYaw = desiredYaw;
      pitch = targetPitch = desiredPitch;
    }
    updateHallDetection();
  }

  function teleportToExhibit(exhibit) {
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

  function setConfig(partial) {
    Object.assign(config, partial);
  }

  function resetConfig() {
    Object.assign(config, DEFAULT_NAV_CONFIG);
    return { ...config };
  }

  function getConfig() {
    return { ...config };
  }

  function setJoystickVector(nx, ny) {
    joyX = Math.max(-1, Math.min(1, nx));
    joyY = Math.max(-1, Math.min(1, ny));
    if (Math.hypot(joyX, joyY) > 0.05) {
      moveQueue = [];
    }
  }

  // ---- POINTER, WHEEL & KEYBOARD EVENTS ----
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
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved = 0;
  }

  function onPointerMove(e) {
    if (!isDragging) {
      if (mode === 'interior' && !isUiBlocking()) {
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

    const baseSens = e.pointerType === 'touch' ? 0.0046 : 0.0032;
    const sens = baseSens * config.lookSensitivity;
    // Default (invertDrag=false): drag left turns camera left (scene shifts right), drag up looks up
    const dir = config.invertDrag ? 1 : -1;

    targetYaw += dx * sens * dir;
    targetPitch += dy * sens * dir;

    if (mode === 'exterior') {
      targetYaw = Math.max(-0.42, Math.min(0.42, targetYaw));
      targetPitch = Math.max(-0.08, Math.min(0.32, targetPitch));
    } else {
      targetPitch = Math.max(-0.58, Math.min(0.58, targetPitch));
    }
  }

  function onPointerUp(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;

    if (dragMoved > 10 || mode !== 'interior' || isUiBlocking()) return;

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
        moveQueue = buildWalkQueue(camera.position.x, camera.position.z, pt.x, pt.z);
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

  function onWheel(e) {
    if (mode !== 'interior' || isUiBlocking() || config.wheelStepSpeed <= 0) return;
    e.preventDefault();
    moveQueue = [];
    // Scroll up (negative deltaY) moves forward; scroll down moves backward
    const delta = Math.sign(-e.deltaY) * Math.min(1.5, Math.abs(e.deltaY) / 90);
    wheelImpulse = THREE.MathUtils.clamp(
      wheelImpulse + delta * config.wheelStepSpeed * 1.65,
      -config.walkSpeed * 1.2,
      config.walkSpeed * 1.2
    );
  }

  function onKeyDown(e) {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (isUiBlocking()) return;
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('wheel', onWheel, { passive: false });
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

      const doorT = Math.min(1, t * 1.65);
      setDoorOpenProgress(doorT);

      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      camera.position.lerpVectors(enterStartPos, INTERIOR_START, ease);
      camera.position.y = THREE.MathUtils.lerp(enterStartPos.y, EYE_HEIGHT, ease);

      yaw = targetYaw = THREE.MathUtils.lerp(yaw, 0, Math.min(1, clampedDt * 5));
      pitch = targetPitch = THREE.MathUtils.lerp(pitch, 0.02, Math.min(1, clampedDt * 5));
      camera.rotation.set(pitch, yaw, 0);

      if (t >= 1) {
        mode = 'interior';
        applyResponsiveCamera();
        onModeChange?.('interior');
        updateHallDetection();
      }
      return;
    }

    // Smooth look interpolation (higher inertia -> softer camera pan)
    const lookSmooth = 1 - Math.exp(-(24 - config.inertia * 13) * clampedDt);
    yaw += (targetYaw - yaw) * lookSmooth;
    pitch += (targetPitch - pitch) * lookSmooth;

    if (mode === 'interior') {
      const uiBlocked = isUiBlocking();

      // 1. Combine keyboard (WASD/Arrows) + virtual joystick input
      let fwd = uiBlocked ? 0 : joyY;
      let strafe = uiBlocked ? 0 : joyX;
      if (!uiBlocked) {
        if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
      }

      const inputMag = Math.hypot(fwd, strafe);
      let desiredVx = 0;
      let desiredVz = 0;

      if (inputMag > 0.01) {
        moveQueue = [];
        const norm = Math.min(1, inputMag);
        const nf = (fwd / inputMag) * norm;
        const ns = (strafe / inputMag) * norm;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        desiredVx = (-sinY * nf + cosY * ns) * config.walkSpeed;
        desiredVz = (-cosY * nf - sinY * ns) * config.walkSpeed;
      } else if (Math.abs(wheelImpulse) > 0.02) {
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        desiredVx = -sinY * wheelImpulse;
        desiredVz = -cosY * wheelImpulse;
        wheelImpulse *= Math.exp(-6.5 * clampedDt);
      } else if (moveQueue.length > 0 && !uiBlocked) {
        const wp = moveQueue[0];
        const dx = wp.x - camera.position.x;
        const dz = wp.z - camera.position.z;
        const dist = Math.hypot(dx, dz);
        const arrivalRadius = moveQueue.length > 1 ? 0.35 : 0.1;

        if (dist < arrivalRadius) {
          moveQueue.shift();
        } else {
          // Gentle ease-out slowdown on final approach to target
          const isFinal = moveQueue.length === 1;
          const slowdown = isFinal ? Math.min(1, dist / 1.15 + 0.18) : 1;
          const spd = config.clickWalkSpeed * slowdown;
          desiredVx = (dx / dist) * spd;
          desiredVz = (dz / dist) * spd;
        }
      } else {
        wheelImpulse = 0;
      }

      // 2. Smooth velocity damping (inertia = 0 snappy, inertia = 0.9 silky glide)
      const dampRate = 26 - config.inertia * 21.5; // range ~26 down to ~6.2
      const velBlend = 1 - Math.exp(-dampRate * clampedDt);
      velX += (desiredVx - velX) * velBlend;
      velZ += (desiredVz - velZ) * velBlend;

      const stepX = velX * clampedDt;
      const stepZ = velZ * clampedDt;

      if (Math.hypot(stepX, stepZ) > 0.0004) {
        const prevX = camera.position.x;
        const prevZ = camera.position.z;
        const next = clampToWalkable(camera.position, prevX + stepX, prevZ + stepZ);
        camera.position.x = next.x;
        camera.position.z = next.z;

        const actualMove = Math.hypot(next.x - prevX, next.z - prevZ);
        currentSpeed = actualMove / Math.max(clampedDt, 0.001);

        // If blocked completely during click-to-walk, cancel queue gracefully
        if (moveQueue.length > 0 && actualMove < 0.0015 && Math.hypot(desiredVx, desiredVz) > 0.2) {
          moveQueue = [];
          velX = 0;
          velZ = 0;
        }

        updateHallDetection();
      } else {
        currentSpeed = 0;
      }

      // 3. Subtle walking head-bob (breath feel)
      if (config.headBob && currentSpeed > 0.2) {
        const ratio = Math.min(1, currentSpeed / Math.max(1.5, config.walkSpeed));
        bobPhase += currentSpeed * clampedDt * 2.55;
        const targetBob = Math.sin(bobPhase) * 0.022 * ratio;
        bobOffset += (targetBob - bobOffset) * Math.min(1, clampedDt * 12);
      } else {
        bobOffset += (0 - bobOffset) * Math.min(1, clampedDt * 10);
      }
      camera.position.y = EYE_HEIGHT + bobOffset;

      // 4. Fade floor destination ring gracefully
      if (ringAlpha > 0) {
        ringAlpha = Math.max(0, ringAlpha - clampedDt * 1.15);
        ringMat.opacity = ringAlpha;
        const s = 1 + (1 - ringAlpha) * 0.48;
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
      speed: currentSpeed,
    };
  }

  return {
    update,
    enterGallery,
    returnToExterior,
    teleportTo,
    teleportToExhibit,
    setConfig,
    resetConfig,
    getConfig,
    setJoystickVector,
    onResize: applyResponsiveCamera,
    getState,
  };
}

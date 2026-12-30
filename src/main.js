import './style.css';
import * as THREE from 'three';
import galleryData from './data/exhibits.json';
import { buildPalaceExterior } from './scene/palaceExterior.js';
import { buildGalleryInterior } from './scene/galleryInterior.js';
import { buildArtworkMounts } from './scene/artworkMounts.js';
import { createNavigationController } from './scene/navigation.js';
import { createLightbox } from './ui/lightbox.js';
import { createGalleryHUD } from './ui/hud.js';
import { createMovementControls } from './ui/movementControls.js';

function createTwilightSkyDome() {
  const geo = new THREE.SphereGeometry(85, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#132035') },
      midColor: { value: new THREE.Color('#2d4361') },
      horizonColor: { value: new THREE.Color('#9a6b52') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.04, 0.24, h));
        col = mix(col, topColor, smoothstep(0.24, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function init() {
  const container = document.getElementById('app');
  const loadingVeil = document.getElementById('loading-veil');

  // 1. Renderer configured for crisp museum colors & smooth mobile frame rate
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  // 2. Scene & Camera
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a2638');
  scene.add(createTwilightSkyDome());

  // Soft balanced ambient fill so dark wood & celadon walls never crush to pure black
  scene.add(new THREE.AmbientLight('#f7efe2', 0.62));

  const camera = new THREE.PerspectiveCamera(
    56,
    window.innerWidth / window.innerHeight,
    0.1,
    140
  );

  // 3. Build Palace Exterior + Two-Hall Interior + 20 Mounted Artworks
  const exterior = buildPalaceExterior(scene);
  const interior = buildGalleryInterior(scene);
  const { clickableArtworks } = buildArtworkMounts(scene, galleryData.exhibits);

  // 4. Lightbox & Navigation + HUD
  let navigation;
  const lightbox = createLightbox(galleryData.exhibits, {
    onWalkToExhibit: (ex) => navigation?.teleportToExhibit(ex),
  });

  let hud;
  let movementControls;
  navigation = createNavigationController({
    camera,
    domElement: renderer.domElement,
    scene,
    floorMesh: interior.floorMesh,
    walkableZones: interior.walkableZones,
    clickableArtworks,
    onSelectExhibit: (ex) => lightbox.openByExhibit(ex),
    onModeChange: (nextMode) => {
      hud?.setMode(nextMode);
      movementControls?.setMode(nextMode);
    },
    onHallChange: (hallId) => hud?.setHall(hallId),
    setDoorOpenProgress: exterior.setDoorOpenProgress,
  });

  movementControls = createMovementControls(navigation);

  hud = createGalleryHUD({
    exhibition: galleryData.exhibition,
    exhibits: galleryData.exhibits,
    navigation,
    lightbox,
    onToggleMovePanel: () => movementControls.toggle(),
  });

  // Expose lightweight helper for automated QA verification
  window.__GALLERY__ = {
    getState: () => navigation.getState(),
    enterGallery: () => navigation.enterGallery(),
    teleportTo: (x, z, yaw, pitch) => navigation.teleportTo(x, z, yaw, pitch),
    teleportToExhibit: (slot) => {
      const ex = galleryData.exhibits.find((e) => e.slot === slot);
      if (ex) navigation.teleportToExhibit(ex);
    },
  };

  // Resize listener
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    navigation.onResize();
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Animation loop
  const clock = new THREE.Clock();
  let firstFrameRendered = false;

  function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    navigation.update(dt);
    hud.updateMapMarker();
    movementControls.updateTelemetry();
    renderer.render(scene, camera);

    if (!firstFrameRendered) {
      firstFrameRendered = true;
      setTimeout(() => {
        loadingVeil?.classList.add('fade-out');
        setTimeout(() => loadingVeil?.remove(), 650);
      }, 280);
    }
  }

  animate();
}

init();

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildGift } from './models';

/**
 * Один WebGL-контекст на всё приложение.
 * Каждый подарок — обычный <canvas> в разметке (никаких проблем с z-index и скроллом),
 * в него копируется кадр из общего рендерера.
 */

const RES = 384;
const FRAME_GATE = 30; // мс → ~30 fps, этого хватает и не греет телефон

type Entry = {
  el: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (t: number) => void;
  t: number;
};

let renderer: THREE.WebGLRenderer | null = null;
let envTexture: THREE.Texture | null = null;
let broken = false;
let raf = 0;
let prev = 0;

const entries = new Set<Entry>();

function init(): boolean {
  if (renderer) return true;
  if (broken) return false;
  try {
    const canvas = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    r.setPixelRatio(1);
    r.setSize(RES, RES, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.92;

    const pmrem = new THREE.PMREMGenerator(r);
    envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    canvas.addEventListener('webglcontextlost', () => {
      broken = true;
      renderer = null;
      stop();
    });

    renderer = r;
    return true;
  } catch {
    broken = true;
    return false;
  }
}

function start() {
  if (raf || !renderer) return;
  prev = performance.now();
  raf = requestAnimationFrame(loop);
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

function loop(now: number) {
  raf = requestAnimationFrame(loop);
  if (!renderer) return;
  if (now - prev < FRAME_GATE) return;

  const dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;

  for (const e of entries) {
    e.t += dt;
    try {
      e.update(e.t);
      renderer.render(e.scene, e.camera);
    } catch {
      continue;
    }
    if (!e.ctx) continue;
    e.ctx.clearRect(0, 0, e.el.width, e.el.height);
    e.ctx.drawImage(renderer.domElement, 0, 0, RES, RES, 0, 0, e.el.width, e.el.height);
  }
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry && !mesh.geometry.userData?.shared) mesh.geometry.dispose();
      const m = mesh.material;
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else m?.dispose();
    }
  });
}

export function mountGift(el: HTMLCanvasElement, id: string): (() => void) | null {
  if (!init() || !renderer || !envTexture) return null;

  const scene = new THREE.Scene();
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(3, 4.2, 4);
  const fill = new THREE.DirectionalLight(0x9db8ff, 0.7);
  fill.position.set(-4, 1.2, 2.4);
  const rim = new THREE.DirectionalLight(0xffd9a0, 1.15);
  rim.position.set(-1.2, 3, -4);
  scene.add(key, fill, rim, new THREE.AmbientLight(0xffffff, 0.38));

  const gift = buildGift(id);
  scene.add(gift.root);

  // центрируем и подбираем дистанцию под габариты модели
  const box = new THREE.Box3().setFromObject(gift.root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  gift.root.position.sub(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.2);
  const fov = (camera.fov * Math.PI) / 180;
  const dist = ((maxDim * 0.5) / Math.tan(fov / 2)) * 1.34;
  camera.position.set(0, 0, dist);
  camera.lookAt(0, 0, 0);

  const entry: Entry = {
    el,
    ctx: el.getContext('2d'),
    scene,
    camera,
    update: gift.update,
    t: Math.random() * 8,
  };

  entries.add(entry);
  start();

  return () => {
    entries.delete(entry);
    disposeScene(scene);
    if (entries.size === 0) stop();
  };
}

export function giftsSupported(): boolean {
  if (broken) return false;
  if (renderer) return true;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

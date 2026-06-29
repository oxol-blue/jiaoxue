<template>
  <Teleport to="body">
    <Transition name="preview-fade">
      <div
        v-if="visible"
        class="part-preview"
        :style="{ left: pos.x + 'px', top: pos.y + 'px' }"
        @mouseenter="onEnter"
        @mouseleave="onLeave"
      >
        <div ref="hostEl" class="preview-host"></div>
        <div class="preview-label">
          <span class="dot" :style="{ background: part.color }"></span>
          <span class="text">{{ part.label }}</span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch, nextTick } from "vue";
import * as THREE from "three";
import type { PartDef } from "../three/types";
import { PartFactory } from "../three/PartFactory";

const props = defineProps<{
  visible: boolean;
  pos: { x: number; y: number };
  part: PartDef | null;
}>();

const hostEl = ref<HTMLDivElement | null>(null);
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let mesh: THREE.Group | null = null;
let animFrame = 0;
let resizeObs: ResizeObserver | null = null;
const factory = new PartFactory();

watch(
  () => [props.visible, props.part] as const,
  async ([v, p]) => {
    if (v && p) {
      await nextTick();
      ensureScene();
      rebuildMesh(p);
    } else {
      disposeMesh();
    }
  },
  { immediate: true }
);

watch(
  () => props.pos,
  (p) => {
    if (hostEl.value) {
      const w = 200;
      const h = 200;
      hostEl.value.style.width = w + "px";
      hostEl.value.style.height = h + "px";
    }
  }
);

function ensureScene() {
  if (!hostEl.value) return;
  if (renderer) return;
  const w = 200;
  const h = 200;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 50);
  camera.position.set(2.2, 1.6, 2.6);
  camera.lookAt(0, 0, 0);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x0f172a, 0);
  hostEl.value.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x888899, 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1d6, 1.0);
  key.position.set(3, 4, 2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8ec5ff, 0.5);
  rim.position.set(-2, 2, -2);
  scene.add(rim);

  // 平台
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2.5, 24),
    new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.6 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.6;
  scene.add(ground);

  const tick = () => {
    animFrame = requestAnimationFrame(tick);
    if (mesh) {
      mesh.rotation.y += 0.012;
    }
    renderer!.render(scene!, camera!);
  };
  tick();
}

function rebuildMesh(def: PartDef) {
  if (!scene) return;
  disposeMesh();
  mesh = factory.buildProcedural(def);
  mesh.position.y = 0;
  scene.add(mesh);
}

function disposeMesh() {
  if (mesh && scene) {
    scene.remove(mesh);
    mesh.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mat = m.material as THREE.Material | THREE.Material[];
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
        else mat.dispose();
      }
    });
    mesh = null;
  }
}

function onEnter() {
  // keep visible
}
function onLeave() {
  // noop（外层 v-if 控制显隐）
}

onBeforeUnmount(() => {
  if (animFrame) cancelAnimationFrame(animFrame);
  disposeMesh();
  resizeObs?.disconnect();
  if (renderer) {
    renderer.dispose();
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
  }
  renderer = null;
  scene = null;
  camera = null;
});
</script>

<style scoped>
.part-preview {
  position: fixed;
  z-index: 1200;
  width: 200px;
  height: 220px;
  pointer-events: none;
  transform: translate(12px, 12px);
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(30, 41, 59, 0.92));
  border: 1px solid rgba(99, 102, 241, 0.25);
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
  backdrop-filter: blur(12px);
  padding: 8px 8px 0;
  display: grid;
  grid-template-rows: 1fr auto;
}
.preview-host {
  width: 100%;
  height: 100%;
  border-radius: 8px;
  overflow: hidden;
  background: radial-gradient(circle at 50% 70%, rgba(99, 102, 241, 0.18), transparent 60%);
}
.preview-label {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 4px 8px;
  font-size: 12px;
  color: #fff;
  font-weight: 600;
}
.preview-label .dot { width: 8px; height: 8px; border-radius: 50%; }

.preview-fade-enter-active, .preview-fade-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.preview-fade-enter-from { opacity: 0; transform: translate(12px, 12px) scale(0.92); }
.preview-fade-leave-to { opacity: 0; transform: translate(12px, 12px) scale(0.96); }
</style>

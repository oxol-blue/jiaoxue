<template>
  <div class="split">
    <aside class="panel">
      <div class="panel-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="12" r="3"/>
        </svg>
        装机部件
      </div>
      <p class="muted text-sm" style="margin-bottom: 12px;">点击部件选中，再点击主板上的插槽安装</p>
      <div class="tool-list">
        <button v-for="item in componentList" :key="item.id" class="secondary comp-btn"
          :class="{ active: selectedComp?.id === item.id, installed: item.installed }"
          :disabled="item.installed"
          @click="selectComponent(item)">
          <span class="comp-icon" :style="{ background: item.color }"></span>
          <span>{{ item.label }}</span>
          <span v-if="item.installed" class="comp-done">✓</span>
        </button>
      </div>
      <hr />
      <div class="tool-list">
        <button class="secondary" @click="reset">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 4v6h6M23 20v-6h-6"/>
            <path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15"/>
          </svg>
          重置全部
        </button>
      </div>
    </aside>

    <section class="panel canvas-shell">
      <div ref="container" class="canvas-host"></div>
      <div class="toolbar">
        <button class="ghost" @click="rotateCamera(-0.3)" title="左转">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <button class="ghost" @click="rotateCamera(0.3)" title="右转">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>
        <button class="ghost" @click="resetCamera" title="复位视角">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
          </svg>
        </button>
        <div class="toolbar-sep"></div>
        <button @click="emitSubmit" :disabled="remainingCount > 0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          提交检测
        </button>
      </div>
    </section>

    <aside class="panel">
      <div class="panel-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        安装状态
      </div>
      <div class="status-list">
        <div v-for="item in componentList" :key="item.id" class="status-item"
          :class="{ done: item.installed }">
          <div class="status-dot" :class="{ done: item.installed }"></div>
          <span>{{ item.label }}</span>
          <span class="status-tag" v-if="item.installed">已安装</span>
          <span class="status-tag pending" v-else>待安装</span>
        </div>
      </div>
      <hr />
      <div class="knowledge-card" v-if="selectedComp">
        <div class="knowledge-title">{{ selectedComp.label }}</div>
        <p class="knowledge-body">{{ selectedComp.knowledge }}</p>
      </div>
      <p v-else class="muted text-sm">点击左侧部件查看说明</p>
    </aside>
  </div>
</template>

<script setup lang="ts">
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { Asset, TaskDetail } from "../services/api";

const props = defineProps<{ assets: Asset[]; task: TaskDetail }>();
const emit = defineEmits<{ submit: [state: AssemblyState] }>();

interface CompDef {
  id: string; label: string; kind: string; color: string;
  slotX: number; slotY: number; slotZ: number;
  slotW: number; slotH: number; slotD: number;
  knowledge: string;
  installed: boolean;
}

interface AssemblyState { parts: Array<{ id: string; kind: string; slot?: string }>; connections: Array<{ from: string; to: string }> }

const container = ref<HTMLDivElement>();
const selectedComp = ref<CompDef>();

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let raycaster: THREE.Raycaster;
let mouse: THREE.Vector2;
let slotMeshes: Map<string, THREE.Object3D> = new Map();
let partMeshes: Map<string, THREE.Object3D> = new Map();
let animFrame = 0;
let resizeObs: ResizeObserver;

const componentList = ref<CompDef[]>([
  { id: "cpu", label: "CPU 处理器", kind: "cpu", color: "#c8963e",
    slotX: 0, slotY: 0.08, slotZ: 0.5, slotW: 0.9, slotH: 0.8, slotD: 0.08,
    knowledge: "CPU（中央处理器）是计算机的大脑，负责执行所有指令。Intel 和 AMD 是两大主流厂商，安装时需注意金三角标记与插槽对齐。", installed: false },
  { id: "memory", label: "内存条", kind: "memory", color: "#3d9b6d",
    slotX: 1.2, slotY: 0.08, slotZ: 0.2, slotW: 1.4, slotH: 0.3, slotD: 0.08,
    knowledge: "内存（RAM）是临时存储，断电后数据消失。DDR4/DDR5 是当前主流标准，频率越高数据传输越快。安装时两端同时按下。", installed: false },
  { id: "storage", label: "固态硬盘", kind: "storage", color: "#64748b",
    slotX: 1.6, slotY: 0.08, slotZ: -1.2, slotW: 1.2, slotH: 0.6, slotD: 0.08,
    knowledge: "SSD（固态硬盘）使用闪存芯片存储数据，读写速度远超传统机械硬盘。M.2 NVMe 是目前最快的接口标准。", installed: false },
  { id: "psu", label: "电源供应器", kind: "psu", color: "#334155",
    slotX: -0.8, slotY: 0.08, slotZ: -1.2, slotW: 1.2, slotH: 0.6, slotD: 0.08,
    knowledge: "电源（PSU）将交流电转为各部件所需的直流电。80 PLUS 认证标识转换效率，金牌/白金级效率更高更省电。", installed: false },
  { id: "gpu", label: "独立显卡", kind: "gpu", color: "#a855f7",
    slotX: -0.6, slotY: 0.08, slotZ: -0.3, slotW: 1.8, slotH: 0.3, slotD: 0.08,
    knowledge: "显卡（GPU）负责图形渲染。NVIDIA 和 AMD 是两大主流厂商。独立显卡拥有专用显存（VRAM），适合游戏和 AI 计算。", installed: false }
]);

const remainingCount = computed(() => componentList.value.filter((c) => !c.installed).length);

function selectComponent(comp: CompDef) {
  if (comp.installed) return;
  selectedComp.value = selectedComp.value?.id === comp.id ? undefined : comp;
}

function reset() {
  for (const c of componentList.value) c.installed = false;
  selectedComp.value = undefined;
  rebuildScene();
}

function rotateCamera(angle: number) {
  if (!controls) return;
  const pos = camera.position;
  const r = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
  const theta = Math.atan2(pos.z, pos.x) + angle;
  camera.position.x = r * Math.cos(theta);
  camera.position.z = r * Math.sin(theta);
  controls.update();
}

function resetCamera() {
  camera.position.set(6, 5, 8);
  controls.target.set(0, 0, 0);
  controls.update();
}

function emitSubmit() {
  const parts: Array<{ id: string; kind: string; slot?: string }> = [];
  for (const c of componentList.value) {
    if (c.installed) parts.push({ id: c.id, kind: c.kind, slot: c.id });
  }
  emit("submit", { parts, connections: [] });
}

function onClick(event: MouseEvent) {
  if (!renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  const slotArr = Array.from(slotMeshes.values());
  const hits = raycaster.intersectObjects(slotArr, true);
  if (hits.length > 0 && selectedComp.value) {
    const hit = hits[0].object;
    let slotId = "";
    let obj: THREE.Object3D | undefined = hit;
    while (obj) {
      if (obj.userData.slotId) { slotId = obj.userData.slotId; break; }
      obj = obj.parent || undefined;
    }
    const comp = componentList.value.find((c) => c.id === slotId);
    if (comp && !comp.installed && comp.kind === selectedComp.value.kind) {
      comp.installed = true;
      selectedComp.value = undefined;
      rebuildScene();
    }
    return;
  }

  const partArr = Array.from(partMeshes.values());
  const partHits = raycaster.intersectObjects(partArr, true);
  if (partHits.length > 0) {
    let slotId = "";
    let obj: THREE.Object3D | undefined = partHits[0].object;
    while (obj) {
      if (obj.userData.slotId) { slotId = obj.userData.slotId; break; }
      obj = obj.parent || undefined;
    }
    const comp = componentList.value.find((c) => c.id === slotId);
    if (comp && comp.installed) {
      comp.installed = false;
      rebuildScene();
    }
  }
}

function rebuildScene() {
  if (!scene) return;
  slotMeshes.forEach((m) => scene.remove(m));
  partMeshes.forEach((m) => scene.remove(m));
  slotMeshes.clear();
  partMeshes.clear();
  drawMotherboard();
  for (const comp of componentList.value) {
    drawSlot(comp);
    if (comp.installed) drawPart(comp);
  }
}

function drawMotherboard() {
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.12, 4.8),
    new THREE.MeshStandardMaterial({ color: 0x1a3a5c, roughness: 0.6, metalness: 0.1 })
  );
  board.position.set(0, 0, 0);
  board.castShadow = true; board.receiveShadow = true;
  scene.add(board);

  const traceMat = new THREE.MeshStandardMaterial({ color: 0x2a5a8c, roughness: 0.8 });
  for (let i = -2; i <= 2; i += 0.8) {
    const trace = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 4.2), traceMat);
    trace.position.set(i, 0.07, 0);
    scene.add(trace);
  }

  const chipset = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.02, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x3a6a9c, roughness: 0.5 })
  );
  chipset.position.set(-1.2, 0.07, 0.8);
  scene.add(chipset);

  const pcieSlots = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.02, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 })
  );
  pcieSlots.position.set(-0.6, 0.07, -0.3);
  scene.add(pcieSlots);

  const ramSlots = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.02, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 })
  );
  ramSlots.position.set(1.2, 0.07, 0.2);
  scene.add(ramSlots);
}

function drawSlot(comp: CompDef) {
  const isSelected = selectedComp.value?.id === comp.id;
  const isInstalled = comp.installed;
  const color = isInstalled ? 0x6a9acc : isSelected ? 0xfbbf24 : 0x4a7aac;
  const opacity = isInstalled ? 0.1 : isSelected ? 0.35 : 0.2;

  const g = new THREE.Group();
  g.position.set(comp.slotX, comp.slotY, comp.slotZ);
  g.userData.slotId = comp.id;

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(comp.slotW, comp.slotD, comp.slotH),
    new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.5, metalness: 0.2 })
  );
  g.add(box);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(comp.slotW, comp.slotD, comp.slotH)),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: isSelected ? 0.9 : 0.4 })
  );
  g.add(edges);

  scene.add(g);
  slotMeshes.set(comp.id, g);
}

function drawPart(comp: CompDef) {
  const g = new THREE.Group();
  g.position.set(comp.slotX, comp.slotY + comp.slotD * 0.75 + 0.08, comp.slotZ);
  g.userData.slotId = comp.id;

  if (comp.kind === "cpu") buildCPU(g, comp);
  else if (comp.kind === "memory") buildMemory(g, comp);
  else if (comp.kind === "storage") buildStorage(g, comp);
  else if (comp.kind === "psu") buildPSU(g, comp);
  else if (comp.kind === "gpu") buildGPU(g, comp);

  scene.add(g);
  partMeshes.set(comp.id, g);
}

function buildCPU(g: THREE.Group, comp: CompDef) {
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.04, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 })
  );
  base.position.y = 0.02;
  g.add(base);

  const ihs = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.03, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x888899, roughness: 0.3, metalness: 0.7 })
  );
  ihs.position.y = 0.055;
  g.add(ihs);

  const text = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.005, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.5 })
  );
  text.position.set(0, 0.075, 0.15);
  g.add(text);

  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      if (Math.abs(i) > 2 || Math.abs(j) > 2) {
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.03, 4),
          new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8, roughness: 0.2 })
        );
        pin.position.set(i * 0.07, -0.01, j * 0.07);
        g.add(pin);
      }
    }
  }

  const triangle = new THREE.Mesh(
    new THREE.ConeGeometry(0.04, 0.005, 3),
    new THREE.MeshStandardMaterial({ color: 0xffcc00 })
  );
  triangle.position.set(-0.25, 0.08, 0.25);
  triangle.rotation.x = Math.PI / 2;
  g.add(triangle);
}

function buildMemory(g: THREE.Group, comp: CompDef) {
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.04, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1a3a2c, roughness: 0.6 })
  );
  pcb.position.y = 0.02;
  g.add(pcb);

  const chips = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.02, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 })
  );
  chips.position.y = 0.05;
  g.add(chips);

  const contacts = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.01, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xccaa44, metalness: 0.9, roughness: 0.2 })
  );
  contacts.position.y = -0.005;
  g.add(contacts);

  const notch = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.045, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x1a3a2c, roughness: 0.6 })
  );
  notch.position.set(0.1, 0.02, 0);
  g.add(notch);
}

function buildStorage(g: THREE.Group, comp: CompDef) {
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.04, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x445566, roughness: 0.5 })
  );
  body.position.y = 0.02;
  g.add(body);

  const label = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.005, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })
  );
  label.position.set(0, 0.045, 0);
  g.add(label);

  const chip = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.02, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 })
  );
  chip.position.set(-0.15, 0.055, 0);
  g.add(chip);
}

function buildPSU(g: THREE.Group, comp: CompDef) {
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.06, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x222233, roughness: 0.6 })
  );
  body.position.y = 0.03;
  g.add(body);

  const fan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.01, 16),
    new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.8 })
  );
  fan.position.set(0, 0.065, 0);
  fan.rotation.x = Math.PI / 2;
  g.add(fan);

  const fanBlade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.005, 8),
    new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.6 })
  );
  fanBlade.position.set(0, 0.068, 0);
  fanBlade.rotation.x = Math.PI / 2;
  g.add(fanBlade);

  const connector = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.03, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.7 })
  );
  connector.position.set(0.35, 0.01, 0);
  g.add(connector);
}

function buildGPU(g: THREE.Group, comp: CompDef) {
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.04, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.6 })
  );
  pcb.position.y = 0.02;
  g.add(pcb);

  const shroud = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.06, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x333344, roughness: 0.5 })
  );
  shroud.position.y = 0.07;
  g.add(shroud);

  const fan1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.01, 12),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 })
  );
  fan1.position.set(-0.35, 0.1, 0);
  fan1.rotation.x = Math.PI / 2;
  g.add(fan1);

  const fan2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.01, 12),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 })
  );
  fan2.position.set(0.35, 0.1, 0);
  fan2.rotation.x = Math.PI / 2;
  g.add(fan2);

  const ioBracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.06, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.7, roughness: 0.3 })
  );
  ioBracket.position.set(0.72, 0.05, 0);
  g.add(ioBracket);
}

function initScene() {
  const el = container.value;
  if (!el) return;
  const w = el.clientWidth;
  const h = el.clientHeight;
  if (w < 10 || h < 10) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0f2f5);

  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
  camera.position.set(6, 5, 8);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3;
  controls.maxDistance = 20;
  controls.update();

  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();

  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(8, 12, 6);
  dirLight.castShadow = true;
  scene.add(dirLight);
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
  fillLight.position.set(-4, 3, -6);
  scene.add(fillLight);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ color: 0xd0d5dd, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.5;
  ground.receiveShadow = true;
  scene.add(ground);

  renderer.domElement.addEventListener("click", onClick);
  rebuildScene();
  animate();
}

function animate() {
  if (!controls || !renderer || !scene || !camera) return;
  controls.update();
  renderer.render(scene, camera);
  animFrame = requestAnimationFrame(animate);
}

function handleResize() {
  if (!renderer || !camera || !container.value) return;
  const w = container.value.clientWidth;
  const h = container.value.clientHeight;
  if (w < 10 || h < 10) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

onMounted(async () => {
  await nextTick();
  resizeObs = new ResizeObserver(() => {
    if (!renderer) { initScene(); }
    else { handleResize(); }
  });
  if (container.value) resizeObs.observe(container.value);
});

onBeforeUnmount(() => {
  resizeObs?.disconnect();
  if (animFrame) cancelAnimationFrame(animFrame);
  renderer?.domElement.removeEventListener("click", onClick);
  renderer?.dispose();
});
</script>

<style scoped>
.comp-btn { justify-content: flex-start; gap: 8px; }
.comp-btn.installed { opacity: 0.6; }
.comp-icon { width: 12px; height: 12px; border-radius: 3px; flex-shrink: 0; }
.comp-done { margin-left: auto; color: var(--success); font-weight: 700; }
button.active { border-color: var(--primary) !important; background: var(--primary-light) !important; color: var(--primary) !important; }

.status-list { display: grid; gap: 8px; }
.status-item { display: flex; align-items: center; gap: 8px; font-size: 14px; }
.status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--border); flex-shrink: 0; }
.status-dot.done { background: var(--success); }
.status-tag { margin-left: auto; font-size: 12px; color: var(--text-secondary); }
.status-tag.pending { color: var(--warning); }

.knowledge-card {
  border-radius: var(--radius-sm);
  background: #f8fafc;
  padding: 12px;
}
.knowledge-title { font-size: 14px; font-weight: 600; margin-bottom: 6px; }
.knowledge-body { font-size: 13px; line-height: 1.6; color: var(--text-secondary); }
</style>


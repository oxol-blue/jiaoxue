<template>
  <div class="split">
    <aside class="panel">
      <div class="panel-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/>
          <line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>
        </svg>
        网络设备
      </div>
      <div class="tool-list">
        <button v-for="asset in assets" :key="asset.id" class="secondary" @click="addDevice(asset)">
          + {{ asset.name }}
        </button>
      </div>
      <hr />
      <div class="tool-list">
        <button class="secondary" :disabled="selected.length !== 2" @click="connectSelected">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
          </svg>
          连接选中设备
        </button>
        <button class="secondary" @click="reset">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 4v6h6M23 20v-6h-6"/>
            <path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15"/>
          </svg>
          重置
        </button>
      </div>
    </aside>

    <section class="panel canvas-shell">
      <div class="canvas-host">
        <div ref="host" style="width: 100%; height: 100%;"></div>
      </div>
      <div class="toolbar">
        <button class="ghost" @click="zoom(1.15)" title="放大">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>
        <button class="ghost" @click="zoom(0.85)" title="缩小">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>
        <div class="toolbar-sep"></div>
        <button @click="emitSubmit">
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
          <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
        </svg>
        属性面板
      </div>
      <template v-if="activeDevice">
        <label>
          设备名
          <input v-model="activeDevice.name" @input="draw" />
        </label>
        <label>
          IP 地址
          <input v-model="activeDevice.ip" placeholder="192.168.1.10" />
        </label>
        <label>
          子网掩码
          <input v-model="activeDevice.mask" placeholder="255.255.255.0" />
        </label>
        <label>
          网关
          <input v-model="activeDevice.gateway" placeholder="192.168.1.1" />
        </label>
      </template>
      <p v-else class="muted text-sm">点击画布中的设备后编辑名称和 IP 配置。</p>
      <hr v-if="links.length" />
      <div v-if="links.length" class="feedback">
        <div v-for="link in links" :key="link.from + link.to" class="feedback-item success">
          <div class="feedback-dot success"></div>
          {{ link.from }} ↔ {{ link.to }}
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import Konva from "konva";
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { Asset, TaskDetail } from "../services/api";

defineProps<{ assets: Asset[]; task: TaskDetail }>();
const emit = defineEmits<{ submit: [state: NetworkState] }>();

interface NetworkDevice { id: string; kind: string; name: string; x: number; y: number; color: string; ip?: string; mask?: string; gateway?: string }
interface NetworkState { devices: NetworkDevice[]; links: Array<{ from: string; to: string }> }

const host = ref<HTMLDivElement>();
const stage = ref<Konva.Stage>();
const layer = ref<Konva.Layer>();
const devices = ref<NetworkDevice[]>([]);
const links = ref<Array<{ from: string; to: string }>>([]);
const selected = ref<string[]>([]);
const activeDevice = computed(() => devices.value.find((d) => d.id === selected.value.at(-1)));

function addDevice(asset: Asset) {
  const count = devices.value.filter((d) => d.kind === asset.meta.kind).length + 1;
  const prefix = asset.meta.kind === "pc" ? "PC" : asset.meta.kind === "server" ? "Server" : asset.name;
  devices.value.push({
    id: asset.meta.kind + "-" + Date.now() + "-" + count,
    kind: asset.meta.kind,
    name: prefix + "-" + count,
    x: 80 + count * 38,
    y: 80 + devices.value.length * 46,
    color: asset.meta.color,
    mask: "255.255.255.0"
  });
  draw();
}

function connectSelected() {
  const pair = selected.value.slice(-2);
  const from = devices.value.find((d) => d.id === pair[0])?.name;
  const to = devices.value.find((d) => d.id === pair[1])?.name;
  if (!from || !to || from === to) return;
  if (!links.value.some((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))) {
    links.value.push({ from, to });
  }
  draw();
}

function reset() { devices.value = []; links.value = []; selected.value = []; draw(); }
function zoom(m: number) { if (stage.value) { const s = stage.value.scaleX() * m; stage.value.scale({ x: s, y: s }); } }
function emitSubmit() { emit("submit", { devices: devices.value, links: links.value }); }

function draw() {
  if (!layer.value) return;
  layer.value.destroyChildren();
  links.value.forEach(drawLink);
  devices.value.forEach(drawDevice);
  layer.value.draw();
}

function drawLink(link: { from: string; to: string }) {
  const from = devices.value.find((d) => d.name === link.from);
  const to = devices.value.find((d) => d.name === link.to);
  if (!from || !to) return;
  layer.value?.add(new Konva.Line({
    points: [from.x + 55, from.y + 28, to.x + 55, to.y + 28],
    stroke: "#94a3b8",
    strokeWidth: 3,
    lineCap: "round"
  }));
}

function drawDevice(device: NetworkDevice) {
  const isSelected = selected.value.includes(device.id);
  const g = new Konva.Group({ x: device.x, y: device.y, draggable: true });
  g.add(new Konva.Rect({ width: 110, height: 56, fill: device.color, stroke: isSelected ? "#fbbf24" : "#fff", strokeWidth: isSelected ? 4 : 1.5, cornerRadius: 8, shadowBlur: 6, shadowOpacity: 0.15 }));
  g.add(new Konva.Text({ x: 8, y: 10, width: 94, text: device.name, fill: "#fff", align: "center", fontSize: 14, fontStyle: "600" }));
  g.add(new Konva.Text({ x: 8, y: 31, width: 94, text: device.ip || "未配置 IP", fill: "rgba(255,255,255,0.75)", align: "center", fontSize: 12 }));
  g.on("click", () => { selected.value = [...selected.value.filter((id) => id !== device.id), device.id].slice(-2); draw(); });
  g.on("dragmove", () => { device.x = g.x(); device.y = g.y(); draw(); });
  layer.value?.add(g);
}

onMounted(async () => {
  await nextTick();
  const w = host.value?.clientWidth || 800;
  stage.value = new Konva.Stage({ container: host.value!, width: w, height: 520 });
  layer.value = new Konva.Layer();
  stage.value.add(layer.value);
  draw();
});

onBeforeUnmount(() => stage.value?.destroy());
</script>

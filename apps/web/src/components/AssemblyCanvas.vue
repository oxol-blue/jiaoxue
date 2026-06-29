<template>
  <div class="split">
    <aside class="panel">
      <div class="panel-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="3"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
        装机部件
      </div>
      <div class="tool-list">
        <button
          v-for="asset in assets"
          :key="asset.id"
          class="secondary"
          @click="addPart(asset)"
        >
          + {{ asset.name }}
        </button>
      </div>
      <hr />
      <div class="tool-list">
        <button class="secondary" @click="connectPower">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
          连接电源到主板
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
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        状态反馈
      </div>
      <p class="muted text-sm" style="margin-bottom: 12px;">
        拖入部件后放到主板对应插槽，松开鼠标会自动吸附。
      </p>
      <div class="feedback">
        <div v-for="item in localFeedback" :key="item" class="feedback-item warning">
          <div class="feedback-dot warning"></div>
          {{ item }}
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import Konva from "konva";
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { Asset, TaskDetail } from "../services/api";

const props = defineProps<{ assets: Asset[]; task: TaskDetail }>();
const emit = defineEmits<{ submit: [state: AssemblyState] }>();

interface SlotConfig { id: string; label: string; kind: string; x: number; y: number; width: number; height: number }
interface AssemblyPart { id: string; kind: string; label: string; slot?: string; x: number; y: number; color: string }
interface AssemblyState { parts: Array<{ id: string; kind: string; slot?: string }>; connections: Array<{ from: string; to: string }> }

const host = ref<HTMLDivElement>();
const stage = ref<Konva.Stage>();
const layer = ref<Konva.Layer>();
const parts = ref<AssemblyPart[]>([]);
const connections = ref<Array<{ from: string; to: string }>>([]);

const slots = computed<SlotConfig[]>(() => (props.task.config as { slots?: SlotConfig[] }).slots || []);

const localFeedback = computed(() => {
  const messages: string[] = [];
  for (const slot of slots.value) {
    if (!parts.value.some((p) => p.kind === slot.kind && p.slot === slot.id)) {
      messages.push(slot.label + " 还没有正确安装");
    }
  }
  if (!connections.value.some((c) => c.from === "psu" && c.to === "motherboard")) {
    messages.push("主板供电还没有连接");
  }
  return messages.length ? messages : ["当前关键步骤已完成，可以提交检测"];
});

function addPart(asset: Asset) {
  const i = parts.value.length + 1;
  parts.value.push({ id: asset.meta.kind + "-" + Date.now() + "-" + i, kind: asset.meta.kind, label: asset.name, x: 32, y: 50 + i * 48, color: asset.meta.color });
  draw();
}

function connectPower() {
  if (!connections.value.some((c) => c.from === "psu" && c.to === "motherboard")) {
    connections.value.push({ from: "psu", to: "motherboard" });
  }
}

function reset() { parts.value = []; connections.value = []; draw(); }
function zoom(m: number) { if (stage.value) { const s = stage.value.scaleX() * m; stage.value.scale({ x: s, y: s }); } }

function emitSubmit() {
  emit("submit", { parts: parts.value.map((p) => ({ id: p.id, kind: p.kind, slot: p.slot })), connections: connections.value });
}

function draw() {
  if (!layer.value) return;
  layer.value.destroyChildren();
  drawMotherboard();
  slots.value.forEach(drawSlot);
  parts.value.forEach(drawPart);
  layer.value.draw();
}

function drawMotherboard() {
  const g = new Konva.Group({ x: 310, y: 80 });
  g.add(new Konva.Rect({ width: 420, height: 380, fill: "#1e3a5f", cornerRadius: 12, shadowBlur: 12, shadowOpacity: 0.15 }));
  g.add(new Konva.Text({ x: 20, y: 16, text: "主板", fill: "rgba(255,255,255,0.6)", fontSize: 13 }));
  g.add(new Konva.Circle({ x: 400, y: 360, radius: 6, fill: "rgba(255,255,255,0.15)" }));
  layer.value?.add(g);
}

function drawSlot(slot: SlotConfig) {
  const g = new Konva.Group({ x: slot.x, y: slot.y });
  g.add(new Konva.Rect({ width: slot.width, height: slot.height, stroke: "rgba(255,255,255,0.5)", dash: [6, 4], cornerRadius: 6, fill: "rgba(255,255,255,0.06)" }));
  g.add(new Konva.Text({ x: 8, y: 8, width: slot.width - 16, text: slot.label, fill: "rgba(255,255,255,0.7)", fontSize: 13 }));
  layer.value?.add(g);
}

function drawPart(part: AssemblyPart) {
  const g = new Konva.Group({ x: part.x, y: part.y, draggable: true });
  g.add(new Konva.Rect({ width: 112, height: 38, fill: part.color, cornerRadius: 8, shadowBlur: 6, shadowOpacity: 0.2 }));
  g.add(new Konva.Text({ x: 8, y: 11, width: 96, text: part.label, fill: "#fff", align: "center", fontSize: 14, fontStyle: "500" }));
  g.on("dragend", () => {
    const pos = g.position();
    const matched = slots.value.find((s) => s.kind === part.kind && pos.x > s.x - 40 && pos.x < s.x + s.width && pos.y > s.y - 30 && pos.y < s.y + s.height);
    if (matched) { part.slot = matched.id; part.x = matched.x + 8; part.y = matched.y + Math.max(8, (matched.height - 38) / 2); }
    else { part.slot = undefined; part.x = pos.x; part.y = pos.y; }
    draw();
  });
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

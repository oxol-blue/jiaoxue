<template>
  <div class="workbench">
    <div class="topbar-row">
      <div class="title-area">
        <h1 class="gradient-animated">电脑装机 3D 模拟</h1>
        <div class="title-argb-bar"></div>
        <p class="muted text-sm title-sub">拖拽左侧部件到 3D 画布对应插槽 · 鼠标右键平移 · 滚轮缩放</p>
        <div class="hotkey-chips" aria-label="快捷键提示">
          <span class="hotkey-chip" :class="{ pressed: pressedKey === '1' || pressedKey === '2' || pressedKey === '3' || pressedKey === '4' || pressedKey === '5' }" title="视角预设"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M3 12h18M3 18h18" /></svg><kbd>1</kbd>-<kbd>5</kbd>视角</span>
          <span class="hotkey-chip" :class="{ pressed: pressedKey === 'r' }" title="复位视角"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg><kbd>R</kbd>复位</span>
          <span class="hotkey-chip" :class="{ pressed: pressedKey === 't' }" title="引导模式"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" /></svg><kbd>T</kbd>引导</span>
          <span class="hotkey-chip" :class="{ pressed: pressedKey === 'm' }" title="静音"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" /></svg><kbd>M</kbd>静音</span>
          <span class="hotkey-chip" :class="{ pressed: pressedKey === 'escape' }" title="重置"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M23 20v-6h-6" /><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10" /></svg><kbd>Esc</kbd>重置</span>
          <span class="hotkey-chip" :class="{ pressed: pressedKey === 'n' }" title="需求选型"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg><kbd>N</kbd>选型</span>
        </div>
      </div>
      <div class="topbar-actions">
        <div class="task-badges" aria-label="任务状态">
          <span class="badge running" title="用时">
            <svg class="badge-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
            <span class="pulse"></span>
            <span class="value">{{ elapsedText }}</span>
          </span>
          <span class="badge progress-badge" :title="`进度 ${store.displayedInstalledCount} / ${store.totalCount}`">
            <span class="badge-ring" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24">
                <circle class="ring-bg" cx="12" cy="12" r="9" />
                <circle class="ring-fg" cx="12" cy="12" r="9" :style="{ strokeDashoffset: ringOffset }" />
              </svg>
            </span>
            <span class="value">{{ store.displayedInstalledCount }} / {{ store.totalCount }}</span>
          </span>
          <span class="badge score-badge" :class="{ gold: store.displayedScore >= 100 }" title="得分">
            <svg class="badge-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 15 9 22 9.5 17 14.5 18.5 22 12 18 5.5 22 7 14.5 2 9.5 9 9 12 2" />
            </svg>
            <span class="value">{{ store.displayedScore }}</span>
          </span>
        </div>
        <TutorialSwitch />
        <button class="ghost icon-btn" :class="{ active: store.requirementPanelOpen }" title="需求选型 [N]" @click="store.toggleRequirementPanel()">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
        <button class="ghost icon-btn" :title="store.muted ? '取消静音 [M]' : '静音 [M]'" @click="onToggleMute">
          <svg v-if="!store.muted" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
          </svg>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
          <span v-if="store.muted" class="muted-cross" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
              <line x1="4" y1="4" x2="20" y2="20" />
            </svg>
          </span>
        </button>
      </div>
    </div>

    <RequirementPanel
      v-if="store.requirementPanelOpen"
      @close="store.toggleRequirementPanel()"
    />

    <div class="split">
      <PartCatalog
        :active-drag-id="activeDragId"
        @open-knowledge="onOpenKnowledge"
        @drag-start="onDragStart"
        @hover="onPartHover"
        @preview-show="onPreviewShow"
        @preview-hide="onPreviewHide"
      />

      <section class="panel canvas-shell panel-stagger-enter panel-stagger-2">
        <div ref="canvasHost" class="canvas-host"></div>
        <Toolbar
          :view-name="viewName"
          :tutorial-mode="store.tutorialMode"
          :focus-active="focusActive"
          :pressed-key="pressedKey"
          @rotate="onRotate"
          @reset-camera="onResetCamera"
          @set-view="onSetView"
          @reset="onAskReset"
          @submit="onSubmit"
          @focus-step="onFocusStep"
        />
        <SlotTooltip
          :visible="!!hoveredSlot && !!hoveredSlotPos"
          :pos="hoveredSlotPos"
          :label="hoveredSlotLabel"
          :kind="hoveredSlotKind"
          :status="hoveredSlotState"
        />
        <Transition name="toast">
          <div v-if="toast" class="toast with-progress" :class="toast.level" :key="toast.id">
            <span class="toast-bar"></span>
            <svg v-if="toast.level === 'success'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <svg v-else-if="toast.level === 'error'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{{ toast.text }}</span>
            <span class="toast-progress" :key="`p-${toast.id}`"></span>
          </div>
        </Transition>
      </section>

      <aside class="panel panel-stagger-enter panel-stagger-3">
        <div class="panel-title">
          <span class="argb-pulse-dot"></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          安装状态
        </div>

        <div class="stat-cards" :class="{ done: store.completed }">
          <div class="stat-card">
            <span class="stat-label">已用时</span>
            <span class="stat-value" :key="`time-${bumpingKey}`">{{ statElapsedText }}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">已装 / 总数</span>
            <span class="stat-value" :key="`cnt-${bumpingKey}`">{{ store.displayedInstalledCount }} / {{ store.totalCount }}</span>
          </div>
          <div class="stat-card score">
            <span class="stat-label">得分</span>
            <span class="stat-value" :class="{ gold: store.displayedScore >= 100 }" :key="`score-${bumpingKey}`">{{ store.displayedScore }}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">模式</span>
            <span class="stat-value" style="font-size: 13px;">{{ store.tutorialMode ? '引导模式' : '自由模式' }}</span>
          </div>
        </div>

        <ul class="status-list" v-if="store.parts.length > 0">
          <li v-for="p in store.parts" :key="p.id" :class="{ done: store.isPartInstalled(p.id), current: store.tutorialMode && store.currentStep === p.kind && !store.isPartInstalled(p.id) }" :style="{ '--p-color': p.color }">
            <span class="bar" aria-hidden="true"></span>
            <div class="indicator" :class="statusClass(p.id)">
              <span v-if="store.isPartInstalled(p.id)">✓</span>
              <span v-else-if="store.tutorialMode && store.currentStep === store.getPartById(p.id)?.kind">→</span>
            </div>
            <span class="label">{{ p.label }}</span>
            <!-- 当前步骤：右侧 ARGB 渐变指向箭头（呼应 3D targetPillar） -->
            <span
              v-if="store.tutorialMode && store.currentStep === store.getPartById(p.id)?.kind && !store.isPartInstalled(p.id)"
              class="aim-arrow"
              aria-hidden="true"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="url(#aim-grad)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="13 6 19 12 13 18" />
              </svg>
            </span>
            <span class="tag" :class="store.isPartInstalled(p.id) ? 'tag-green' : 'tag-gray'">
              {{ store.isPartInstalled(p.id) ? '已安装' : '待安装' }}
            </span>
          </li>
        </ul>
        <div v-else class="empty-state-mini">
          <span>暂无部件状态</span>
        </div>
        <!-- 共享的 ARGB 渐变定义（aim-arrow 使用） -->
        <svg width="0" height="0" style="position: absolute;" aria-hidden="true">
          <defs>
            <linearGradient id="aim-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#06b6d4" />
              <stop offset="100%" stop-color="#2563eb" />
            </linearGradient>
          </defs>
        </svg>
        <hr />
        <div v-if="store.tutorialMode" class="guide-card">
          <div class="guide-title">
            <span class="argb-pulse-dot"></span>
            引导步骤
          </div>
          <ol class="guide-list">
            <li v-for="(k, i) in REQUIRED_ORDER" :key="k" :class="{
              done: store.installOrder.includes(k),
              current: store.currentStep === k && !store.installOrder.includes(k)
            }">
              <span class="step-no">{{ i + 1 }}</span>
              <span class="step-label">{{ stepLabel(k) }}</span>
              <span v-if="store.installOrder.includes(k)" class="check">✓</span>
              <span v-else-if="store.currentStep === k" class="arrow">→</span>
            </li>
          </ol>
        </div>
        <p v-else class="muted text-sm">关闭引导后，可自由尝试不同安装顺序（提交时按真实顺序给分）。</p>
      </aside>
    </div>

    <KnowledgeDrawer
      :open="!!knowledgePart"
      :part="knowledgePart"
      @close="knowledgePart = null"
    />
    <ConfirmDialog
      :open="showResetDialog"
      title="确认重置"
      message="将清空所有已安装部件，确定要继续吗？"
      confirm-text="重置"
      cancel-text="取消"
      variant="warning"
      @confirm="onConfirmReset"
      @cancel="showResetDialog = false"
    />
    <CompletionModal
      :open="showCompletion"
      @close="showCompletion = false"
      @again="onReset"
      @back="emit('back')"
    />
    <PartPreview3D
      :visible="!!previewPart"
      :pos="previewPos"
      :part="previewPart"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, nextTick } from "vue";
import * as THREE from "three";
import PartCatalog from "./PartCatalog.vue";
import Toolbar, { type ViewName } from "./Toolbar.vue";
import TutorialSwitch from "./TutorialSwitch.vue";
import KnowledgeDrawer from "./KnowledgeDrawer.vue";
import ConfirmDialog from "./ConfirmDialog.vue";
import CompletionModal from "./CompletionModal.vue";
import SlotTooltip from "./SlotTooltip.vue";
import RequirementPanel from "./RequirementPanel.vue";
import { useAssemblyStore } from "../../stores/assembly";
import { useThreeScene } from "../three/useThreeScene";
import { DragController } from "../three/DragController";
import { audioManager } from "../three/AudioManager";
import type { PartDef, PartKind, SlotState } from "../three/types";
import { REQUIRED_ORDER } from "../three/types";
import { MISMATCH_HINTS } from "../../data/knowledge";

const emit = defineEmits<{
  submit: [payload: SubmissionPayload];
  back: [];
}>();

export interface SubmissionPayload {
  parts: Array<{ id: string; kind: string; slot?: string }>;
  installOrder: PartKind[];
  tutorialMode: boolean;
  durationMs: number;
}

const store = useAssemblyStore();
const canvasHost = ref<HTMLDivElement | null>(null);
const activeDragId = ref<string | null>(null);
const knowledgePart = ref<PartDef | null>(null);
const showResetDialog = ref(false);
const showCompletion = ref(false);
const hoveredSlot = ref<string | null>(null);
const hoveredSlotPos = ref<{ x: number; y: number } | null>(null);
const hoveredSlotState = ref<SlotState>("idle");
const toast = ref<{ text: string; level: "success" | "error" | "info"; id: number } | null>(null);
const viewName = ref<ViewName>("default");
const focusActive = ref(false);
/** 键盘按下高亮（1-5 / R / T / M / Esc） */
const pressedKey = ref<string | null>(null);
let pressedKeyTimer = 0;

/** 顶部徽章用时（实时 mm:ss，跟随时间跳动） */
const elapsedText = computed(() => store.elapsedText);
/** 右侧 stat-card 用时：通关后用 displayedElapsedSec 缓动到位，否则实时 */
const statElapsedText = computed(() => {
  if (store.completed) {
    const s = store.displayedElapsedSec;
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, "0")}`;
  }
  return store.elapsedText;
});
/** 数字 bump 反馈：每次变化时 key++，使对应 .stat-value 重新挂载触发放大动画 */
const bumpingKey = ref(0);
watch(
  () => [store.installedCount, store.displayedScore],
  () => {
    bumpingKey.value++;
  }
);

/** 进度环周长（r=9, 2πr ≈ 56.55），根据 installedCount 推进 strokeDashoffset */
const RING_CIRCUMFERENCE = 2 * Math.PI * 9;
const ringOffset = computed(() => {
  const pct = store.totalCount > 0 ? store.displayedInstalledCount / store.totalCount : 0;
  return RING_CIRCUMFERENCE * (1 - pct);
});

let dragController: DragController | null = null;
let toastTimer = 0;
let entranceReady = false;
// 入场动画结束后通知一次（标记 controls 可被 drag 状态接管）
const onEntranceDone = () => { entranceReady = true; }

const scene = useThreeScene(canvasHost, {
  parts: computed(() => store.parts),
  installed: computed(() => store.installed),
  highlightedSlot: computed(() => store.highlightedSlot),
  activeDragPart: computed(() => store.parts.find((p) => p.id === activeDragId.value) ?? null),
  completed: computed(() => store.completed),
  tutorialMode: computed(() => store.tutorialMode),
  currentStep: computed(() => store.currentStep),
  onEntranceDone
});

onMounted(async () => {
  await nextTick();
  scene.init();
  const r = scene.renderer.value;
  if (!r) return;
  audioManager.setMuted(store.muted);

  dragController = new DragController({
    renderer: r.renderer,
    camera: r.camera,
    container: canvasHost.value!,
    scene: r.scene as unknown as THREE.Scene,
    getNearestSlot: (p) => scene.getNearestSlot(p),
    getSlotPosition: (id) => scene.getSlotPosition(id),
    onSlotHover: () => undefined,
    onDragStateChange: (dragging) => {
      // 入场动画结束后才接管 controls.enabled，避免与入场动画的 camera 推近冲突
      if (!entranceReady) return;
      r.controls.enabled = !dragging;
    },
    callbacks: {
      onStart: (p) => {
        activeDragId.value = p.id;
        audioManager.click();
      },
      onMove: (point, nearestId, distance) => {
        // 鼠标投影到画布坐标
        if (scene.renderer.value && nearestId) {
          const pos = scene.getSlotScreenPos(nearestId, canvasHost.value!.clientWidth, canvasHost.value!.clientHeight);
          if (pos) {
            hoveredSlot.value = nearestId;
            hoveredSlotPos.value = pos;
          }
        } else {
          hoveredSlot.value = null;
          hoveredSlotPos.value = null;
        }
        // 引导虚线：拖拽时显示从 ghost 到 currentStep 插槽
        scene.updateGuideLine(point);
        // 标记 nearest slot 状态
        if (nearestId && distance < 0.6) {
          scene.setSlotState(nearestId, "drag-near");
        }
        // 清理其他 drag-near
        for (const slot of ["cpu", "memory", "storage", "gpu", "psu"]) {
          if (slot !== nearestId && scene.slotManager.value?.getState(slot) === "drag-near") {
            scene.setSlotState(slot, "idle");
          }
        }
      },
      onDrop: () => {
        activeDragId.value = null;
        hoveredSlot.value = null;
        hoveredSlotPos.value = null;
        scene.updateGuideLine(null);
      },
      onInstall: (p, slotId) => {
        if (store.installPart(p.id, slotId)) {
          audioManager.snap();
          // 触发插槽安装瞬间闪光
          scene.flashSlot(slotId);
          const slotLabel = store.getSlotById(slotId)?.label ?? "插槽";
          showToast({ level: "success", text: `${p.label} → ${slotLabel}，已安装` });
        }
      },
      onError: (p, slotId) => {
        audioManager.error();
        scene.triggerErrorShake(slotId);
        // 错误原因查表，给出具体提示
        const hint = MISMATCH_HINTS[p.kind]?.[slotId] ?? `${p.label} 不匹配此插槽`;
        showToast({ level: "error", text: `注意：${hint}` });
      }
    }
  });
});

onBeforeUnmount(() => {
  dragController?.dispose();
});

/** 键盘按下高亮 + 快捷键处理 */
function handleKeydown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  const k = e.key.toLowerCase();
  const shortcutKeys = ["1", "2", "3", "4", "5", "r", "t", "m", "escape", "n"];
  if (!shortcutKeys.includes(k)) return;
  pressedKey.value = k;
  if (pressedKeyTimer) clearTimeout(pressedKeyTimer);
  pressedKeyTimer = window.setTimeout(() => (pressedKey.value = null), 1200);

  // 触发对应快捷键行为
  switch (k) {
    case "1": onSetView("default"); break;
    case "2": onSetView("top"); break;
    case "3": onSetView("front"); break;
    case "4": onSetView("side"); break;
    case "5": onSetView("bottom"); break;
    case "r": onResetCamera(); break;
    case "t": store.toggleTutorial(); break;
    case "m": onToggleMute(); break;
    case "escape": onAskReset(); break;
    case "n": store.toggleRequirementPanel(); break;
  }
}

onMounted(() => window.addEventListener("keydown", handleKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", handleKeydown));

watch(
  () => store.installed,
  () => {
    if (store.completed) {
      audioManager.success();
      // 通关 Toast（与 CompletionModal 错开 0.3s）
      setTimeout(() => {
        showToast({ level: "success", text: "装机完成 🎉 全部部件正确安装" }, 2400);
      }, 200);
      setTimeout(() => (showCompletion.value = true), 800);
    }
  },
  { deep: true }
);

watch(
  () => store.muted,
  (m) => audioManager.setMuted(m)
);

// 装机特写视角：引导模式 + 步骤切换时镜头自动平移到目标插槽
watch(
  () => store.currentStep,
  (kind) => {
    if (store.tutorialMode && entranceReady && kind) {
      focusActive.value = true;
      // 延迟 300ms 让插槽 transition 完成再切换视角
      setTimeout(() => {
        scene.focusView();
      }, 300);
    }
  }
);

const hoveredSlotLabel = computed(() => {
  if (!hoveredSlot.value) return "";
  const slot = store.getSlotById(hoveredSlot.value);
  return slot?.label ?? "";
});
const hoveredSlotKind = computed(() => store.getSlotById(hoveredSlot.value!)?.kind ?? "");

function onOpenKnowledge(p: PartDef) {
  audioManager.unlock();
  audioManager.tick();
  knowledgePart.value = p;
}

function onDragStart(p: PartDef, e: PointerEvent) {
  if (!store.canInstallInTutorial(p.id) || store.isPartInstalled(p.id)) return;
  audioManager.unlock();
  dragController?.startDragFromCard(p, e);
}

function onPartHover(partId: string | null) {
  if (!partId) {
    store.setHighlightedSlot(null);
    return;
  }
  const part = store.getPartById(partId);
  if (part) store.setHighlightedSlot(part.id);
}

function onRotate(angle: number) {
  scene.renderer.value?.rotateCameraY(angle);
}
function onResetCamera() {
  scene.renderer.value?.resetCamera();
}
function onSetView(name: ViewName) {
  viewName.value = name;
  focusActive.value = false;
  scene.setView(name);
}
function onFocusStep() {
  focusActive.value = true;
  scene.focusView();
}
function onAskReset() {
  if (Object.keys(store.installed).length === 0) {
    onReset();
    return;
  }
  showResetDialog.value = true;
}
function onConfirmReset() {
  showResetDialog.value = false;
  onReset();
}
function onReset() {
  store.reset();
  scene.resetScene();
  showCompletion.value = false;
}

function onToggleMute() {
  store.toggleMuted();
  audioManager.click();
}

function onSubmit() {
  if (store.remainingCount > 0) return;
  const payload: SubmissionPayload = {
    parts: store.parts
      .filter((p) => store.isPartInstalled(p.id))
      .map((p) => ({ id: p.id, kind: p.kind, slot: store.installed[p.id] })),
    installOrder: store.installOrder,
    tutorialMode: store.tutorialMode,
    durationMs: Date.now() - store.startedAt
  };
  emit("submit", payload);
}

function statusClass(id: string) {
  if (store.isPartInstalled(id)) return "done";
  if (store.tutorialMode && store.currentStep === store.getPartById(id)?.kind) return "current";
  return "todo";
}

function stepLabel(kind: PartKind) {
  return store.parts.find((p) => p.kind === kind)?.label ?? kind;
}

function showToast(t: { text: string; level: "success" | "error" | "info" }, duration?: number) {
  const finalDuration = duration ?? (t.level === "success" ? 1600 : t.level === "error" ? 2000 : 1800);
  toast.value = { ...t, id: Date.now() + Math.random() };
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.value = null), finalDuration);
}
</script>

<style scoped>
.workbench { display: grid; gap: 18px; }
.topbar-row {
  display: flex; justify-content: space-between; align-items: flex-end;
  gap: 16px; flex-wrap: wrap;
  padding: 10px 4px 12px;
  position: relative;
}
.topbar-row::after {
  content: "";
  position: absolute;
  left: 0; right: 0; bottom: 0; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(37, 99, 235, 0.35), rgba(6, 182, 212, 0.35), rgba(168, 85, 247, 0.25), transparent);
}
.title-area h1 {
  font-size: 28px; margin: 0 0 6px; font-weight: 800; letter-spacing: -0.5px;
  line-height: 1.15;
}
.title-area .title-sub { margin: 0; opacity: 0.78; font-size: 12.5px; }
.title-area .title-argb-bar { margin-top: 4px; }
.topbar-actions { display: flex; align-items: center; gap: 10px; }

.icon-btn { width: 36px; height: 36px; padding: 0; justify-content: center; }

.status-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
.status-list li {
  position: relative;
  display: flex; align-items: center; gap: 10px;
  font-size: 13px; padding: 8px 10px 8px 14px;
  border-radius: var(--radius-sm);
  background: linear-gradient(135deg, rgba(248, 250, 252, 0.95), rgba(241, 245, 249, 0.7));
  border: 1px solid rgba(226, 232, 240, 0.5);
  transition: all var(--transition);
  overflow: hidden;
}
.status-list li .bar {
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: transparent;
  transition: background var(--transition);
}
.status-list li:hover { transform: translateY(-1px); border-color: rgba(37, 99, 235, 0.2); box-shadow: var(--shadow-sm); }
.status-list li .label { flex: 1; min-width: 0; }
.status-list li.done {
  background: linear-gradient(135deg, rgba(220, 252, 231, 0.6), rgba(187, 247, 208, 0.3));
  border-color: rgba(16, 185, 129, 0.3);
}
.status-list li.done .bar { background: var(--success-grad); }
.status-list li.current {
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.08), rgba(6, 182, 212, 0.04));
  border-color: rgba(37, 99, 235, 0.35);
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.12);
  font-weight: 600;
}
.status-list li.current .bar { background: linear-gradient(180deg, #06b6d4, #2563eb); box-shadow: 0 0 6px rgba(37, 99, 235, 0.45); }
.status-dot { width: 8px; height: 8px; border-radius: 50%; box-shadow: 0 0 0 0 currentColor; }
.status-dot.done { background: var(--success); box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15); }
.status-dot.current { background: var(--primary); animation: pulse-dot 1s ease-in-out infinite; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15); }
.status-dot.todo { background: #cbd5e1; }
@keyframes pulse-dot {
  0%, 100% { transform: scale(1); box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15); }
  50% { transform: scale(1.4); box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.05); }
}
.status-list .tag { margin-left: auto; }
.status-list .tag.tag-green {
  background: var(--success-grad);
  color: #fff;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.3px;
  box-shadow: 0 2px 6px rgba(16, 185, 129, 0.3);
}
.status-list .tag.tag-gray {
  background: rgba(15, 23, 42, 0.06);
  color: var(--text-secondary);
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
}

.guide-card {
  background: linear-gradient(135deg, #eff6ff 0%, #ecfeff 50%, #f5f3ff 100%);
  padding: 14px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(99, 102, 241, 0.15);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.08);
}
.guide-title {
  font-size: 13px; font-weight: 700;
  background: var(--grad-text-primary);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  margin-bottom: 10px;
  letter-spacing: 0.2px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.guide-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 4px; }
.guide-list li {
  display: flex; align-items: center; gap: 8px;
  font-size: 13px; padding: 6px 8px;
  border-radius: 8px;
  color: var(--text-secondary);
  position: relative;
  transition: all var(--transition);
}
.guide-list li.done { color: var(--success); }
.guide-list li.current {
  background: linear-gradient(90deg, rgba(37, 99, 235, 0.08), rgba(6, 182, 212, 0.04));
  color: var(--primary); font-weight: 600;
  box-shadow: inset 3px 0 0 var(--primary), 0 2px 8px rgba(37, 99, 235, 0.08);
}
.step-no {
  width: 22px; height: 22px; border-radius: 50%;
  background: linear-gradient(135deg, #cbd5e1, #94a3b8); color: #fff; font-size: 11px; font-weight: 700;
  display: inline-flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}
.guide-list li.done .step-no {
  background: var(--success-grad);
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);
}
/* 完成态：step-no 数字徽章扫光 */
.guide-list li.done .step-no::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent);
  transform: translateX(-100%);
  pointer-events: none;
  animation: step-scan 700ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes step-scan {
  to { transform: translateX(220%); }
}
.guide-list li.current .step-no {
  background: var(--primary-grad);
  animation: pulse-soft 1.4s ease-in-out infinite;
  box-shadow: 0 2px 10px rgba(37, 99, 235, 0.4);
}
.check { margin-left: auto; color: var(--success); font-weight: 700; }
.arrow { margin-left: auto; color: var(--primary); font-weight: 700; }

/* === status-list 当前行的指向箭头（ARGB 渐变描边 + 脉动） === */
.aim-arrow {
  margin-left: auto;
  margin-right: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  animation: aim-pulse 1s ease-in-out infinite;
  pointer-events: none;
}
@keyframes aim-pulse {
  0%, 100% { transform: translateX(0); filter: drop-shadow(0 0 0 rgba(37,99,235,0)); opacity: 0.85; }
  50% { transform: translateX(2px); filter: drop-shadow(0 0 4px rgba(37,99,235,0.6)); opacity: 1; }
}

/* === stat-card 数字过渡 + bump 反馈 === */
.stat-cards { transition: border-color var(--transition), box-shadow var(--transition); }
.stat-cards.done {
  border-color: rgba(16, 185, 129, 0.35);
  box-shadow: 0 0 0 1px rgba(16, 185, 129, 0.15);
}

/* === 右侧 status-list 空态兜底 === */
.empty-state-mini {
  padding: 16px;
  text-align: center;
  color: var(--text-secondary);
  font-size: 12px;
  border: 1px dashed rgba(148, 163, 184, 0.4);
  border-radius: 10px;
  background: rgba(248, 250, 252, 0.4);
}
.stat-value {
  display: inline-block;
  animation: stat-bump 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
  transition: color var(--transition);
}
@keyframes stat-bump {
  0% { transform: scale(0.88); opacity: 0.4; }
  60% { transform: scale(1.08); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
.stat-value.gold {
  background: linear-gradient(135deg, #d97706 0%, #fbbf24 50%, #f59e0b 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: stat-bump 0.42s cubic-bezier(0.34, 1.56, 0.64, 1), score-gold-pulse 1.6s ease-in-out 0.42s infinite;
}
@keyframes score-gold-pulse {
  0%, 100% { filter: drop-shadow(0 0 0 rgba(245, 158, 11, 0)); }
  50% { filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.55)); }
}

.toast {
  position: absolute;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  display: flex; align-items: center; gap: 8px;
  padding: 10px 18px 14px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.92);
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
  z-index: 100;
  pointer-events: none;
  backdrop-filter: blur(12px);
  overflow: hidden;
  min-width: 200px;
}
.toast.success {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.95), rgba(52, 211, 153, 0.95));
  box-shadow: 0 12px 32px rgba(16, 185, 129, 0.35);
}
.toast.error {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.95), rgba(249, 115, 22, 0.95));
  box-shadow: 0 12px 32px rgba(239, 68, 68, 0.35);
}
.toast.info {
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.95), rgba(6, 182, 212, 0.95));
  box-shadow: 0 12px 32px rgba(37, 99, 235, 0.35);
}

.toast-enter-active { transition: all 0.42s cubic-bezier(0.34, 1.56, 0.64, 1); }
.toast-leave-active { transition: all 0.28s cubic-bezier(0.5, 0, 0.75, 0); }
.toast-enter-from { opacity: 0; transform: translateX(-50%) translateY(24px) scale(0.85); }
.toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(8px) scale(0.98); }
</style>

<template>
  <div
    class="part-card"
    :class="[
      { installed: part.installed, active: isCurrentStep, disabled: isDisabled },
      `state-${status}`
    ]"
    role="button"
    tabindex="0"
    @pointerdown="onPointerDown"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
  >
    <Transition name="bubble">
      <div v-if="isCurrentStep" class="step-bubble" :title="`当前步骤：第 ${stepNo} / ${totalSteps} 步`">
        <span class="bubble-no">第 {{ stepNo }} 步</span>
        <span class="bubble-arrow">▼</span>
      </div>
    </Transition>
    <div class="thumb" :style="{ background: `linear-gradient(135deg, ${part.color}26, ${part.color}55)`, boxShadow: `inset 0 0 0 1px ${part.color}40, 0 4px 12px ${part.color}1f` }">
      <svg viewBox="0 0 64 64" class="thumb-svg">
        <g v-if="part.kind === 'cpu'">
          <rect x="12" y="12" width="40" height="40" rx="3" :fill="part.color" />
          <rect x="18" y="18" width="28" height="28" rx="2" fill="#e8eaed" />
          <rect x="22" y="22" width="20" height="20" rx="1" fill="#c8ccd2" />
          <text x="32" y="35" text-anchor="middle" fill="#1a1f2c" font-size="8" font-weight="700">CPU</text>
          <circle cx="49" cy="16" r="1.8" :fill="part.color" opacity="0.9" />
        </g>
        <g v-else-if="part.kind === 'memory'">
          <rect x="6" y="20" width="52" height="22" rx="3" fill="#e8eaed" />
          <rect x="6" y="24" width="52" height="4" rx="1" fill="#c8ccd2" />
          <rect x="10" y="30" width="44" height="6" fill="#1a1f2c" opacity="0.65" />
          <rect x="6" y="38" width="52" height="3" fill="#d4a951" />
          <rect x="6" y="20" width="52" height="3" :fill="part.color" opacity="0.85" />
        </g>
        <g v-else-if="part.kind === 'storage'">
          <rect x="8" y="22" width="48" height="18" rx="2" fill="#0f3a23" />
          <rect x="11" y="25" width="14" height="9" fill="#3a3e48" />
          <rect x="27" y="25" width="9" height="9" fill="#3a3e48" />
          <rect x="38" y="25" width="9" height="9" fill="#3a3e48" />
          <rect x="11" y="35" width="6" height="3" fill="#d4a951" />
          <rect x="20" y="29" width="20" height="4" fill="#e8eaed" />
          <circle cx="46" cy="31" r="1.6" fill="#06b6d4" />
        </g>
        <g v-else-if="part.kind === 'gpu'">
          <rect x="6" y="16" width="52" height="30" rx="3" fill="#2a2e38" />
          <circle cx="22" cy="31" r="9" fill="none" stroke="#3a3e48" stroke-width="1.5" />
          <circle cx="22" cy="31" r="2" fill="#06b6d4" />
          <circle cx="44" cy="31" r="9" fill="none" stroke="#3a3e48" stroke-width="1.5" />
          <circle cx="44" cy="31" r="2" fill="#06b6d4" />
          <rect x="6" y="13" width="52" height="3" :fill="part.color" opacity="0.9" />
          <rect x="55" y="20" width="3" height="22" fill="#b8bcc4" />
          <rect x="58" y="22" width="1.5" height="3" fill="#9aa0aa" />
          <rect x="58" y="27" width="1.5" height="3" fill="#9aa0aa" />
        </g>
        <g v-else-if="part.kind === 'psu'">
          <rect x="10" y="12" width="44" height="38" rx="3" fill="#22252e" />
          <rect x="10" y="12" width="44" height="2" fill="#9aa0aa" />
          <circle cx="32" cy="28" r="11" fill="none" stroke="#4a5260" stroke-width="2" />
          <g transform="translate(32 28)">
            <path d="M0,-7 L1.5,-2 L7,0 L1.5,2 L0,7 L-1.5,2 L-7,0 L-1.5,-2 Z" fill="#1a1f2c" />
          </g>
          <circle cx="32" cy="28" r="2.5" :fill="part.color" />
          <rect x="14" y="40" width="36" height="3" fill="#e8eaed" />
          <rect x="15" y="40" width="3" height="3" fill="#d4a951" />
        </g>
      </svg>
    </div>
    <div class="info">
      <div class="name">{{ part.label }}</div>
      <div v-if="part.specChips && part.specChips.length" class="spec-chips">
        <span v-for="chip in part.specChips" :key="chip" class="spec-chip">{{ chip }}</span>
      </div>
      <div v-else class="specs">{{ part.specs }}</div>
    </div>
    <button
      v-if="!part.installed"
      class="help"
      type="button"
      @pointerdown.stop
      @click.stop.prevent="emit('open-knowledge', part)"
      title="查看知识"
    >
      ?
    </button>
    <div class="status-dot pop-in" v-if="part.installed" title="已安装">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { PartDef } from "../three/types";
import { REQUIRED_ORDER } from "../three/types";
import { useAssemblyStore } from "../../stores/assembly";

const props = defineProps<{
  part: PartDef;
  status: "pending" | "current" | "installed" | "error";
  activeDragId: string | null;
}>();
const emit = defineEmits<{
  "open-knowledge": [part: PartDef];
  "drag-start": [part: PartDef, event: PointerEvent];
  "hover": [partId: string | null];
  "preview-show": [part: PartDef, event: MouseEvent];
  "preview-hide": [];
}>();

const store = useAssemblyStore();

const part = computed(() => ({
  ...props.part,
  installed: store.isPartInstalled(props.part.id)
}));

const isCurrentStep = computed(() => {
  if (!store.tutorialMode) return false;
  return store.currentStep === props.part.kind && !part.value.installed;
});

/** 当前步骤编号（1-indexed），用于步骤气泡显示 */
const stepNo = computed(() => {
  const idx = REQUIRED_ORDER.indexOf(props.part.kind);
  return idx >= 0 ? idx + 1 : 0;
});
const totalSteps = computed(() => REQUIRED_ORDER.length);

const isDisabled = computed(() => {
  if (part.value.installed) return true;
  if (store.tutorialMode && !isCurrentStep.value) return true;
  return false;
});

function onPointerDown(e: PointerEvent) {
  if (isDisabled.value) return;
  e.preventDefault();
  (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
  emit("drag-start", props.part, e);
}

function onEnter(e: MouseEvent) {
  if (isDisabled.value) return;
  emit("hover", props.part.id);
  emit("preview-show", props.part, e);
}
function onLeave() {
  emit("hover", null);
  emit("preview-hide");
}
</script>

<style scoped>
.part-card {
  position: relative;
  display: grid;
  grid-template-columns: 64px 1fr auto;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px 10px 14px;
  background: var(--surface-glass-strong);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: var(--radius-md);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  cursor: grab;
  transition: transform var(--transition), box-shadow var(--transition), border-color var(--transition), background var(--transition);
  text-align: left;
  color: var(--text);
  font: inherit;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
  overflow: hidden;
}
/* 安装态彩色侧条 */
.part-card.installed {
  border-left: 3px solid v-bind(part.color);
  padding-left: 14px;
}
.part-card:hover:not(.disabled):not(.installed) {
  transform: translateY(-2px);
  border-color: var(--primary);
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.18);
}
.part-card:active:not(.disabled):not(.installed) { cursor: grabbing; transform: scale(0.99); }
.part-card.disabled { cursor: not-allowed; }

.part-card.installed {
  opacity: 0.55;
  background: #f1f5f9;
}
.part-card.installed .name { text-decoration: line-through; text-decoration-color: rgba(15, 23, 42, 0.4); }
/* 已装扫光（沿用 status-list 思路） */
.part-card.installed {
  background: linear-gradient(90deg, #f1f5f9 0%, #f1f5f9 100%);
}
.part-card.installed::after {
  content: "";
  position: absolute;
  top: 0; left: 0; bottom: 0;
  width: 40%;
  background: linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.18), transparent);
  transform: translateX(-100%);
  pointer-events: none;
  animation: partcard-scan 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes partcard-scan {
  to { transform: translateX(260%); }
}

.part-card.active {
  border-color: var(--primary);
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.08), rgba(6, 182, 212, 0.05));
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.18);
  animation: pulse-current 1.4s ease-in-out infinite;
}
@keyframes pulse-current {
  0%, 100% { box-shadow: 0 8px 20px rgba(37, 99, 235, 0.18); }
  50% { box-shadow: 0 8px 28px rgba(37, 99, 235, 0.42); }
}
.part-card.disabled { opacity: 0.4; filter: grayscale(0.4); }

.thumb {
  width: 64px; height: 64px;
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  background: var(--surface);
  position: relative;
  overflow: hidden;
  transition: transform 350ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 350ms ease;
}
.part-card:hover:not(.disabled):not(.installed) .thumb {
  transform: scale(1.08) rotate(-3deg);
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.12);
}
.thumb-svg { width: 100%; height: 100%; position: relative; z-index: 1; }

.info { min-width: 0; }
.name { font-size: 14px; font-weight: 600; color: var(--text); margin-bottom: 2px; }
.specs { font-size: 12px; color: var(--text-secondary); }

.help {
  width: 22px; height: 22px;
  border-radius: 50%;
  background: var(--primary-light);
  color: var(--primary);
  font-weight: 700;
  font-size: 13px;
  display: inline-flex; align-items: center; justify-content: center;
  border: 0;
  cursor: pointer;
  transition: background var(--transition);
}
.help:hover { background: var(--primary); color: #fff; }

.status-dot {
  position: absolute;
  top: 8px; right: 8px;
  width: 22px; height: 22px;
  border-radius: 50%;
  background: var(--success-grad);
  color: #fff;
  display: inline-flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
}

/* 步骤气泡升级为数字徽章 */
.step-bubble {
  position: absolute;
  top: -10px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px 4px;
  border-radius: 999px;
  background: linear-gradient(135deg, #06b6d4 0%, #2563eb 100%);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.4);
  z-index: 10;
  letter-spacing: 0.3px;
  pointer-events: none;
  animation: bubble-pulse 1.4s ease-in-out infinite;
}
.step-bubble .bubble-no { line-height: 1; }
.step-bubble .bubble-arrow {
  font-size: 8px;
  line-height: 1;
  margin-left: 1px;
  opacity: 0.9;
}
.step-bubble::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -3px;
  transform: translateX(-50%) rotate(45deg);
  width: 6px;
  height: 6px;
  background: linear-gradient(135deg, #06b6d4 0%, #2563eb 100%);
  box-shadow: 2px 2px 3px rgba(37, 99, 235, 0.25);
}
@keyframes bubble-pulse {
  0%, 100% { box-shadow: 0 6px 14px rgba(37, 99, 235, 0.4); }
  50% { box-shadow: 0 6px 18px rgba(37, 99, 235, 0.6), 0 0 0 4px rgba(37, 99, 235, 0.15); }
}
.bubble-enter-active { animation: bubble-pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
.bubble-leave-active { transition: all 0.2s ease-in; }
.bubble-leave-to { opacity: 0; transform: translateX(-50%) scale(0.6); }
@keyframes bubble-pop {
  0% { opacity: 0; transform: translateX(-50%) scale(0.4) translateY(4px); }
  60% { opacity: 1; transform: translateX(-50%) scale(1.12) translateY(-2px); }
  100% { opacity: 1; transform: translateX(-50%) scale(1) translateY(0); }
}

/* 当前步骤的 spec-chip 微脉动（更明显的"该你了"提示） */
.part-card.active .spec-chip {
  animation: chip-pulse 1.4s ease-in-out infinite;
}
@keyframes chip-pulse {
  0%, 100% { background: rgba(37, 99, 235, 0.08); border-color: rgba(37, 99, 235, 0.15); }
  50% { background: rgba(37, 99, 235, 0.22); border-color: rgba(37, 99, 235, 0.45); }
}

.part-card.state-error { border-color: var(--danger); animation: shake 0.4s ease-in-out; }
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-6px); }
  40%, 80% { transform: translateX(6px); }
}
</style>

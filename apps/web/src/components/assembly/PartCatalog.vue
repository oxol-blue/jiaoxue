<template>
  <aside class="panel panel-stagger-enter panel-stagger-1">
    <div class="panel-title">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="12" cy="12" r="3" />
      </svg>
      装机部件
    </div>
    <p class="muted text-sm" style="margin-bottom: 14px;">
      {{ store.tutorialMode ? "按引导顺序拖动部件到对应插槽" : "拖动部件到 3D 画布对应插槽" }}
    </p>

    <Transition name="hint-fade">
      <div v-if="store.tutorialMode && store.currentStepHint" class="step-hint" :key="store.currentStep">
        <div class="hint-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0012 2z" />
          </svg>
        </div>
        <div class="hint-body">
          <div class="hint-title">{{ store.currentStepHint.title }}</div>
          <div class="hint-tip">{{ store.currentStepHint.tip }}</div>
        </div>
      </div>
    </Transition>

    <TransitionGroup tag="div" name="card-stagger" class="part-list" :style="{ marginTop: store.tutorialMode && store.currentStepHint ? '14px' : '0' }">
      <PartCard
        v-for="(p, i) in store.parts"
        :key="p.id"
        :part="p"
        :status="cardStatus(p.id)"
        :active-drag-id="activeDragId"
        :style="{ transitionDelay: i * 60 + 'ms' }"
        @open-knowledge="(p) => emit('open-knowledge', p)"
        @drag-start="(p, e) => emit('drag-start', p, e)"
        @hover="(id) => emit('hover', id)"
        @preview-show="(p, e) => emit('preview-show', p, e)"
        @preview-hide="emit('preview-hide')"
      />
    </TransitionGroup>

    <!-- 空态兜底：理论上不会触发，但保证数据缺失时不空白 -->
    <div v-if="store.parts.length === 0" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <line x1="9" y1="9" x2="15" y2="15" />
        <line x1="15" y1="9" x2="9" y2="15" />
      </svg>
      <div class="empty-title">暂无可装机部件</div>
      <div class="empty-tip">请检查任务配置或刷新页面</div>
    </div>

    <hr />
    <div class="progress">
      <div class="progress-row">
        <span class="muted text-sm">装机进度</span>
        <span class="progress-text">{{ installedCount }} / {{ store.totalCount }}</span>
      </div>
      <div class="argb-progress-bar">
        <div class="argb-progress-fill" :style="{ width: progressPct + '%' }"></div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from "vue";
import PartCard from "./PartCard.vue";
import { useAssemblyStore } from "../../stores/assembly";
import type { PartDef } from "../three/types";

defineProps<{
  activeDragId: string | null;
}>();
const emit = defineEmits<{
  "open-knowledge": [part: PartDef];
  "drag-start": [part: PartDef, event: PointerEvent];
  hover: [id: string | null];
  "preview-show": [part: PartDef, event: MouseEvent];
  "preview-hide": [];
}>();

const store = useAssemblyStore();

const installedCount = computed(() => Object.keys(store.installed).length);
const progressPct = computed(() => (installedCount.value / store.totalCount) * 100);

function cardStatus(id: string): "pending" | "current" | "installed" | "error" {
  if (store.isPartInstalled(id)) return "installed";
  if (store.tutorialMode && store.currentStep === store.getPartById(id)?.kind) return "current";
  return "pending";
}
</script>

<style scoped>
.part-list { display: grid; gap: 10px; transition: margin-top 0.3s ease; }
.progress { display: grid; gap: 6px; }
.progress-row { display: flex; justify-content: space-between; align-items: center; }
.progress-text { font-weight: 600; color: var(--text); font-size: 14px; }

.card-stagger-enter-active { transition: all 0.4s ease-out; }
.card-stagger-leave-active { transition: all 0.3s ease-in; position: absolute; }
.card-stagger-enter-from { opacity: 0; transform: translateY(8px); }
.card-stagger-leave-to { opacity: 0; transform: translateX(-12px); }

/* 空态兜底 */
.empty-state {
  display: grid;
  place-items: center;
  gap: 8px;
  padding: 28px 16px;
  border: 1px dashed rgba(148, 163, 184, 0.4);
  border-radius: 12px;
  color: var(--text-secondary);
  background: rgba(248, 250, 252, 0.4);
  text-align: center;
}
.empty-state svg { color: #94a3b8; }
.empty-state .empty-title { font-size: 13px; font-weight: 700; color: var(--text); }
.empty-state .empty-tip { font-size: 12px; opacity: 0.7; }
</style>

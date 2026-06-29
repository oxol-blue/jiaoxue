<template>
  <Transition name="tooltip">
    <div
      v-if="visible && pos"
      class="slot-tooltip"
      :style="{ left: pos.x + 'px', top: pos.y + 'px' }"
    >
      <div class="t-title">
        <span class="kind-icon">{{ icon }}</span>
        <span>{{ label }}</span>
      </div>
      <div class="t-sub" v-if="status">{{ statusText }}</div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { SlotState } from "../three/types";

const props = defineProps<{
  visible: boolean;
  pos: { x: number; y: number } | null;
  label: string;
  kind: string;
  status?: SlotState;
}>();

const statusText = computed(() => {
  switch (props.status) {
    case "idle": return "未安装";
    case "hover": return "拖到此插槽";
    case "drag-near": return "释放以安装";
    case "installing": return "安装中…";
    case "installed": return "已安装";
    case "error": return "类型不匹配";
    default: return "";
  }
});

const icon = computed(() => {
  switch (props.kind) {
    case "cpu": return "▣";
    case "memory": return "▤";
    case "storage": return "▥";
    case "gpu": return "▦";
    case "psu": return "▧";
    default: return "▢";
  }
});
</script>

<style scoped>
.slot-tooltip {
  position: fixed;
  z-index: 500;
  transform: translate(-50%, -120%);
  background: rgba(15, 23, 42, 0.92);
  color: #fff;
  font-size: 12px;
  padding: 6px 10px;
  border-radius: 6px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
  pointer-events: none;
  white-space: nowrap;
}
.slot-tooltip::after {
  content: "";
  position: absolute;
  bottom: -5px;
  left: 50%;
  transform: translateX(-50%);
  border: 5px solid transparent;
  border-top-color: rgba(15, 23, 42, 0.92);
}
.t-title { display: flex; align-items: center; gap: 6px; font-weight: 600; }
.kind-icon { font-size: 14px; }
.t-sub { font-size: 11px; color: #cbd5e1; margin-top: 2px; }

.tooltip-enter-active, .tooltip-leave-active { transition: opacity 0.15s ease; }
.tooltip-enter-from, .tooltip-leave-to { opacity: 0; }
</style>

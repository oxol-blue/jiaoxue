<template>
  <div class="toolbar">
    <button class="ghost toolbar-icon-btn" @click="emit('rotate', -0.3)" title="左转视角 [←]">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="15 18 9 12 15 6" />
      </svg>
    </button>
    <button class="ghost toolbar-icon-btn" @click="emit('rotate', 0.3)" title="右转视角 [→]">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </button>
    <button class="ghost toolbar-icon-btn" @click="emit('reset-camera')" title="复位视角 [R]">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="rotate-on-hover">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M5 12H2M22 12h-3" />
      </svg>
    </button>
    <div class="toolbar-sep"></div>
    <div class="view-pills" role="group" aria-label="视角预设">
      <button
        v-for="v in VIEWS"
        :key="v.name"
        class="view-pill"
        :class="{ active: viewName === v.name, pressed: pressedKey === v.hotkey }"
        :title="`${v.label} [${v.hotkey}]`"
        @click="emit('set-view', v.name)"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <!-- default: 3/4 立方体 -->
          <g v-if="v.name === 'default'">
            <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
            <path d="M12 12l8-4.5M12 12l-8-4.5M12 12v9" />
          </g>
          <!-- top: 俯视 -->
          <g v-else-if="v.name === 'top'">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M12 8v8M9 12l3 3 3-3" />
          </g>
          <!-- front: 正面平视 -->
          <g v-else-if="v.name === 'front'">
            <rect x="3" y="6" width="18" height="12" rx="2" />
            <circle cx="12" cy="12" r="2.5" />
          </g>
          <!-- side: 侧面 -->
          <g v-else-if="v.name === 'side'">
            <path d="M4 4l16 8-16 8V4z" />
            <path d="M4 4v16" />
          </g>
          <!-- bottom: 仰视 -->
          <g v-else-if="v.name === 'bottom'">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M12 16V8M9 12l3-3 3 3" />
          </g>
        </svg>
      </button>
    </div>
    <div class="toolbar-sep"></div>
    <button
      v-if="tutorialMode"
      class="ghost focus-btn"
      :class="{ active: focusActive }"
      :title="focusActive ? '当前步骤特写' : '聚焦到当前步骤插槽'"
      @click="emit('focus-step')"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M5 12H2M22 12h-3" />
      </svg>
      步骤
    </button>
    <button class="secondary" @click="emit('reset')" title="重置 [Esc]">
      <svg class="reset-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M1 4v6h6M23 20v-6h-6" />
        <path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15" />
      </svg>
      重置
    </button>
    <div style="flex: 1;"></div>
    <button class="primary" :disabled="store.remainingCount > 0" @click="emit('submit')" title="提交检测 [Enter]">
      <svg class="submit-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
      提交检测
    </button>
  </div>
</template>

<script setup lang="ts">
import { useAssemblyStore } from "../../stores/assembly";

export type ViewName = "default" | "top" | "front" | "side" | "bottom";

const emit = defineEmits<{
  rotate: [angle: number];
  "reset-camera": [];
  "set-view": [name: ViewName];
  reset: [];
  submit: [];
  "focus-step": [];
}>();

const props = defineProps<{
  viewName: ViewName;
  tutorialMode?: boolean;
  focusActive?: boolean;
  pressedKey?: string | null;
}>();

const store = useAssemblyStore();

const VIEWS: Array<{ name: ViewName; label: string; hotkey: string }> = [
  { name: "default", label: "默认视角（3/4）", hotkey: "1" },
  { name: "top", label: "俯视主板", hotkey: "2" },
  { name: "front", label: "正面平视", hotkey: "3" },
  { name: "side", label: "侧面视角", hotkey: "4" },
  { name: "bottom", label: "底部仰视", hotkey: "5" }
];
</script>

<style scoped>
button.primary {
  background: var(--primary-grad);
  border: 0;
  box-shadow: 0 6px 16px rgba(37, 99, 235, 0.32);
  color: #fff;
}
button.primary:hover:not(:disabled) {
  box-shadow: 0 10px 24px rgba(37, 99, 235, 0.38);
  filter: brightness(1.05);
}

/* 步骤特写按钮激活态 */
.focus-btn.active {
  background: var(--primary-grad);
  color: #fff;
  border-color: transparent;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.4);
}

/* Toolbar 图标按钮 hover 时图标动效 */
.toolbar-icon-btn svg { transition: transform 250ms cubic-bezier(0.22, 1, 0.36, 1); }
.toolbar-icon-btn:nth-child(1):hover svg { transform: translateX(-2px); }
.toolbar-icon-btn:nth-child(2):hover svg { transform: translateX(2px); }
.toolbar-icon-btn .rotate-on-hover { transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1); }
.toolbar-icon-btn:hover .rotate-on-hover { transform: rotate(180deg); }
.secondary .reset-svg { transition: transform 400ms cubic-bezier(0.22, 1, 0.36, 1); }
.secondary:hover .reset-svg { transform: rotate(-90deg); }
.primary .submit-svg { transition: transform 250ms cubic-bezier(0.22, 1, 0.36, 1); }
.primary:hover:not(:disabled) .submit-svg { transform: translateX(2px) translateY(-1px); }
</style>

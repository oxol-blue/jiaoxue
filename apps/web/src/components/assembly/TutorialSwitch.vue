<template>
  <label class="tutorial-switch" :class="{ on: store.tutorialMode }">
    <input type="checkbox" :checked="store.tutorialMode" @change="store.toggleTutorial()" />
    <span class="track">
      <span class="thumb"></span>
    </span>
    <span class="text">
      <span class="text-main">新手引导</span>
      <span class="text-sub">{{ store.tutorialMode ? "已开启" : "自由模式" }}</span>
    </span>
  </label>
</template>

<script setup lang="ts">
import { useAssemblyStore } from "../../stores/assembly";
const store = useAssemblyStore();
</script>

<style scoped>
.tutorial-switch {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px 6px 6px;
  background: var(--surface-glass);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 999px;
  cursor: pointer;
  user-select: none;
  transition: all var(--transition);
}
.tutorial-switch:hover { background: rgba(255, 255, 255, 0.95); }
.tutorial-switch.on {
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.1), rgba(6, 182, 212, 0.08));
  border-color: var(--primary);
}
.tutorial-switch input { display: none; }
.track {
  position: relative;
  width: 36px; height: 20px;
  background: #cbd5e1;
  border-radius: 999px;
  transition: background var(--transition);
}
.thumb {
  position: absolute;
  top: 2px; left: 2px;
  width: 16px; height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: transform var(--transition);
}
.tutorial-switch.on .track { background: var(--primary-grad); }
.tutorial-switch.on .thumb { transform: translateX(16px); }
.text { display: grid; line-height: 1.2; }
.text-main { font-size: 13px; font-weight: 600; color: var(--text); }
.text-sub { font-size: 11px; color: var(--text-secondary); }
</style>

import { defineStore } from "pinia";
import { computed, ref, watch } from "vue";
import type { PartDef, PartKind } from "../components/three/types";
import { DEFAULT_PARTS, DEFAULT_SLOTS } from "../components/three/PartFactory";
import { REQUIRED_ORDER } from "../components/three/types";
import { STEP_HINTS } from "../data/knowledge";

export const useAssemblyStore = defineStore("assembly", () => {
  // 部件定义
  const parts = ref<PartDef[]>(DEFAULT_PARTS);
  const slots = ref(DEFAULT_SLOTS);

  // 已安装映射：partId -> slotId
  const installed = ref<Record<string, string>>({});
  // 安装顺序（kind 数组）
  const installOrder = ref<PartKind[]>([]);
  // 当前引导步骤（kind）
  const currentStep = ref<PartKind>(REQUIRED_ORDER[0]);
  // 引导模式
  const tutorialMode = ref(false);
  // 静音
  const muted = ref(false);
  // 悬浮高亮的插槽
  const highlightedSlot = ref<string | null>(null);
  // 通关完成
  const completed = ref(false);
  // 开始时间
  const startedAt = ref<number>(Date.now());

  // 基础计算属性（必须在 watch 之前定义，否则 watch 内引用会触发 TDZ）
  const remainingCount = computed(
    () => parts.value.filter((p) => !installed.value[p.id]).length
  );
  const totalCount = computed(() => parts.value.length);
  const installedCount = computed(() => Object.keys(installed.value).length);
  const elapsedMs = computed(() => Date.now() - startedAt.value);
  const elapsedText = computed(() => {
    const ms = elapsedMs.value;
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, "0")}`;
  });
  const score = computed(() => installedCount.value * 20);
  const currentStepHint = computed(() => STEP_HINTS[currentStep.value] ?? null);

  // === 进度数字滚动动画（rAF 缓动） ===
  const displayedInstalledCount = ref(0);
  const targetInstalledCount = ref(0);
  let countRaf = 0;
  function tickCount() {
    if (countRaf) cancelAnimationFrame(countRaf);
    const start = displayedInstalledCount.value;
    const end = targetInstalledCount.value;
    if (start === end) return;
    const startTime = performance.now();
    const duration = 600;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const k = ease(t);
      displayedInstalledCount.value = Math.round(start + (end - start) * k);
      if (t < 1) countRaf = requestAnimationFrame(step);
    };
    countRaf = requestAnimationFrame(step);
  }
  watch(
    () => Object.keys(installed.value).length,
    (n) => {
      targetInstalledCount.value = n;
      tickCount();
    }
  );

  // === 得分数字滚动动画（rAF 缓动） ===
  const displayedScore = ref(0);
  let scoreRaf = 0;
  function tickScore() {
    if (scoreRaf) cancelAnimationFrame(scoreRaf);
    const start = displayedScore.value;
    const end = installedCount.value * 20;
    if (start === end) return;
    const startTime = performance.now();
    const duration = 700;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const k = ease(t);
      displayedScore.value = Math.round(start + (end - start) * k);
      if (t < 1) scoreRaf = requestAnimationFrame(step);
    };
    scoreRaf = requestAnimationFrame(step);
  }
  watch(installedCount, () => tickScore());

  // === 通关时用时数字缓动到位（rAF，按秒） ===
  const displayedElapsedSec = ref(0);
  let elapsedRaf = 0;
  function tickElapsed(target: number) {
    if (elapsedRaf) cancelAnimationFrame(elapsedRaf);
    const start = displayedElapsedSec.value;
    const end = target;
    if (start === end) return;
    const startTime = performance.now();
    const duration = 800;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const k = ease(t);
      displayedElapsedSec.value = Math.round(start + (end - start) * k);
      if (t < 1) elapsedRaf = requestAnimationFrame(step);
    };
    elapsedRaf = requestAnimationFrame(step);
  }
  // 通关后冻结显示用时：从 installed 全部到齐时把 elapsedMs/1000 缓动到位
  watch(completed, (c) => {
    if (c) {
      const sec = Math.floor(elapsedMs.value / 1000);
      tickElapsed(sec);
    }
  });

  const isPartInstalled = (id: string) => Boolean(installed.value[id]);
  const getPartById = (id: string) => parts.value.find((p) => p.id === id);
  const getSlotById = (id: string) => slots.value.find((s) => s.id === id);

  function isCorrectSlot(partId: string, slotId: string) {
    const part = getPartById(partId);
    const slot = getSlotById(slotId);
    if (!part || !slot) return false;
    return part.kind === slot.kind;
  }

  /** 引导模式下，是否可以安装该部件（按顺序） */
  function canInstallInTutorial(partId: string) {
    if (!tutorialMode.value) return true;
    const part = getPartById(partId);
    if (!part) return false;
    return part.kind === currentStep.value;
  }

  function installPart(partId: string, slotId: string) {
    if (!isCorrectSlot(partId, slotId)) return false;
    if (isPartInstalled(partId)) return false;
    installed.value[partId] = slotId;
    const part = getPartById(partId);
    if (part && !installOrder.value.includes(part.kind)) {
      installOrder.value.push(part.kind);
    }
    if (tutorialMode.value) {
      const nextIdx = REQUIRED_ORDER.indexOf(currentStep.value) + 1;
      if (nextIdx < REQUIRED_ORDER.length) {
        currentStep.value = REQUIRED_ORDER[nextIdx];
      }
    }
    if (Object.keys(installed.value).length === parts.value.length) {
      completed.value = true;
    }
    return true;
  }

  function uninstallPart(partId: string) {
    const part = getPartById(partId);
    if (!part) return;
    delete installed.value[partId];
    installOrder.value = installOrder.value.filter((k) => k !== part.kind);
    if (tutorialMode.value) {
      const last = installOrder.value[installOrder.value.length - 1];
      currentStep.value = last ?? REQUIRED_ORDER[0];
    }
    completed.value = false;
  }

  function reset() {
    installed.value = {};
    installOrder.value = [];
    currentStep.value = REQUIRED_ORDER[0];
    completed.value = false;
    startedAt.value = Date.now();
  }

  function toggleTutorial() {
    tutorialMode.value = !tutorialMode.value;
    if (tutorialMode.value) {
      const firstUndone = REQUIRED_ORDER.find((k) => {
        return !parts.value.find((p) => p.kind === k && installed.value[p.id]);
      });
      currentStep.value = firstUndone ?? REQUIRED_ORDER[REQUIRED_ORDER.length - 1];
    }
  }

  function toggleMuted() {
    muted.value = !muted.value;
  }

  function setHighlightedSlot(id: string | null) {
    highlightedSlot.value = id;
  }

  return {
    parts,
    slots,
    installed,
    installOrder,
    currentStep,
    currentStepHint,
    tutorialMode,
    muted,
    highlightedSlot,
    completed,
    startedAt,
    remainingCount,
    totalCount,
    installedCount,
    displayedInstalledCount,
    displayedScore,
    displayedElapsedSec,
    elapsedMs,
    elapsedText,
    score,
    isPartInstalled,
    getPartById,
    getSlotById,
    isCorrectSlot,
    canInstallInTutorial,
    installPart,
    uninstallPart,
    reset,
    toggleTutorial,
    toggleMuted,
    setHighlightedSlot
  };
});

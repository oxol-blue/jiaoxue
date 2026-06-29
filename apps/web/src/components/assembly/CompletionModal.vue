<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="overlay" @click.self="emit('close')">
        <div class="modal glass-panel-strong">
          <div class="ring-wrap">
            <div class="completion-ring-bloom">
              <div class="argb-ring"></div>
            </div>
            <svg class="ring-check" viewBox="0 0 100 100">
              <defs>
                <linearGradient id="cm-check" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#10b981" />
                  <stop offset="100%" stop-color="#06b6d4" />
                </linearGradient>
              </defs>
              <polyline points="32,52 46,66 70,40" stroke="url(#cm-check)" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" class="ring-check-anim" />
            </svg>
            <div v-if="showConfetti" class="confetti-host">
              <span
                v-for="c in CONFETTI"
                :key="c.id"
                class="confetti"
                :style="{
                  background: c.color,
                  left: '50%',
                  top: '50%',
                  '--dx': c.dx + 'px',
                  '--dy': c.dy + 'px',
                  '--rot': c.rot + 'deg',
                  animationDelay: c.delay + 'ms'
                }"
              ></span>
            </div>
          </div>
          <h2>装机完成</h2>
          <p class="muted">所有部件已正确安装到对应插槽</p>

          <div class="completion-stats">
            <div class="completion-stat score">
              <div class="v bounce-in" :style="{ animationDelay: '0.25s' }">{{ store.score }}</div>
              <div class="k">得分</div>
            </div>
            <div class="completion-stat">
              <div class="v bounce-in" :style="{ animationDelay: '0.4s' }">{{ formattedTime }}</div>
              <div class="k">用时</div>
            </div>
            <div class="completion-stat">
              <div class="v bounce-in" :style="{ animationDelay: '0.55s' }">{{ store.parts.length }} / {{ store.parts.length }}</div>
              <div class="k">部件</div>
            </div>
          </div>

          <TransitionGroup tag="ul" name="parts-stagger" class="parts" appear>
            <li v-for="(p, i) in store.parts" :key="p.id" :style="{ '--i': i, '--part-color': p.color }">
              <span class="bar"></span>
              <span class="dot" :style="{ background: p.color }"></span>
              <span class="label">{{ p.label }}</span>
              <span class="check">✓</span>
            </li>
          </TransitionGroup>

          <div class="footer-row">
          <button class="share-btn" :class="{ copied }" @click="onShare" :title="copied ? '已复制' : '导出当前 3D 场景为 PNG'">
            <svg v-if="!copied" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
            <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            {{ copied ? '已复制' : '分享截图' }}
          </button>
        </div>

        <div class="actions">
          <button class="secondary" :disabled="isResetting" @click="emit('back')">返回任务</button>
          <button class="primary" :disabled="isResetting" @click="onAgain">
            <span v-if="!isResetting" class="btn-content">再试一次</span>
            <span v-else class="btn-content spinner-wrap">
              <svg class="spinner" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <path d="M21 12a9 9 0 11-6.219-8.56" />
              </svg>
              <span>重置中…</span>
            </span>
          </button>
        </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useAssemblyStore } from "../../stores/assembly";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; again: []; back: [] }>();

const store = useAssemblyStore();
const showConfetti = ref(false);
const isResetting = ref(false);
const copied = ref(false);
let copiedTimer = 0;
let resetTimer = 0;

const formattedTime = computed(() => {
  // 使用 store.elapsedText 保证通关时显示冻结的时间
  return store.elapsedText;
});

const ARGB_COLORS = ["#06b6d4", "#3b82f6", "#a855f7", "#ec4899", "#fb923c", "#10b981"];
function makeConfetti() {
  return Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    const dist = 70 + Math.random() * 60;
    return {
      id: i,
      color: ARGB_COLORS[i % ARGB_COLORS.length],
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      rot: Math.random() * 540 - 270,
      delay: i * 25
    };
  });
}
const CONFETTI = makeConfetti();

/** 再试一次：先 450ms loading 态，渐隐渐显避免硬切 */
function onAgain() {
  if (isResetting.value) return;
  isResetting.value = true;
  if (resetTimer) clearTimeout(resetTimer);
  resetTimer = window.setTimeout(() => {
    emit("again");
    isResetting.value = false;
  }, 450);
}

/** 分享截图：尝试抓取主 3D canvas 导出 PNG */
function onShare() {
  if (copied.value) return;
  // 查找所有 canvas（主场景）
  const canvas = document.querySelector(".canvas-host canvas") as HTMLCanvasElement | null;
  if (!canvas) {
    alert("未找到 3D 画布");
    return;
  }
  try {
    canvas.toBlob((blob) => {
      if (!blob) {
        alert("截图失败");
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `assembly-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      // 成功反馈
      copied.value = true;
      if (copiedTimer) clearTimeout(copiedTimer);
      copiedTimer = window.setTimeout(() => (copied.value = false), 1600);
    }, "image/png");
  } catch (e) {
    alert("截图失败：" + (e as Error).message);
  }
}

watch(
  () => props.open,
  (o) => {
    if (o) {
      showConfetti.value = true;
      setTimeout(() => (showConfetti.value = false), 1300);
    } else {
      // 模态关闭时清理状态
      isResetting.value = false;
      copied.value = false;
    }
  }
);

onBeforeUnmount(() => {
  if (copiedTimer) clearTimeout(copiedTimer);
  if (resetTimer) clearTimeout(resetTimer);
});
</script>

<style scoped>
.overlay {
  position: fixed; inset: 0;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(6px);
  z-index: 1500;
  display: flex; align-items: center; justify-content: center;
  padding: 20px;
}
.modal {
  width: min(460px, 100%);
  padding: 28px 26px;
  text-align: center;
  display: grid;
  gap: 8px;
  justify-items: center;
}

.ring-wrap {
  width: 120px;
  height: 120px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.completion-ring-bloom {
  position: absolute;
  inset: 0;
  display: flex; align-items: center; justify-content: center;
}
.completion-ring-bloom .argb-ring {
  position: relative;
  inset: auto;
  width: 84px;
  height: 84px;
  animation: argb-ring-spin 8s linear infinite;
}
.ring-check {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.ring-check-anim {
  stroke-dasharray: 60;
  stroke-dashoffset: 60;
  animation: cm-draw 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.3s forwards;
  filter: drop-shadow(0 2px 6px rgba(16, 185, 129, 0.5));
}
@keyframes cm-draw {
  to { stroke-dashoffset: 0; }
}

.confetti-host {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

h2 {
  font-size: 22px;
  font-weight: 800;
  margin: 0;
  background: linear-gradient(135deg, #10b981 0%, #06b6d4 50%, #3b82f6 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  letter-spacing: -0.3px;
}
.muted { font-size: 12.5px; margin: 0; }
.parts { list-style: none; padding: 0; margin: 0; width: 100%; display: grid; gap: 4px; }
.parts li {
  position: relative;
  display: flex; align-items: center; gap: 10px;
  font-size: 12.5px; padding: 6px 10px 6px 14px;
  background: #f8fafc; border-radius: var(--radius-sm);
  border: 1px solid rgba(226, 232, 240, 0.5);
  overflow: hidden;
}
.parts li .bar {
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: var(--part-color, var(--primary));
  box-shadow: 0 0 6px var(--part-color, var(--primary));
}
.parts .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.parts .label { flex: 1; }
.parts .check { margin-left: auto; color: var(--success); font-weight: 700; }

/* 数字弹跳到位 */
.bounce-in {
  animation: bounce-in 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  display: inline-block;
}
@keyframes bounce-in {
  0% { transform: scale(0.4); opacity: 0; }
  60% { transform: scale(1.18); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

/* === 部件错相位弹出（80ms 一档） === */
.parts-stagger-enter-active { transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1); transition-delay: calc(var(--i, 0) * 80ms); }
.parts-stagger-leave-active { transition: all 0.2s ease-in; position: absolute; width: 100%; }
.parts-stagger-enter-from { opacity: 0; transform: translateX(-20px); }
.parts-stagger-leave-to { opacity: 0; transform: translateX(20px); }

.footer-row {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  margin-top: 2px;
}

.actions { display: flex; gap: 10px; width: 100%; margin-top: 4px; }
.actions button { flex: 1; justify-content: center; }
.actions button:disabled { opacity: 0.7; cursor: not-allowed; }
.btn-content { display: inline-flex; align-items: center; gap: 6px; }
.spinner { animation: cm-spin 0.9s linear infinite; }
@keyframes cm-spin { to { transform: rotate(360deg); } }

button.primary { background: var(--primary-grad); }

.share-btn.copied {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.18), rgba(52, 211, 153, 0.18));
  color: var(--success);
  border-color: rgba(16, 185, 129, 0.4);
  animation: share-copied 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes share-copied {
  0% { transform: scale(0.96); }
  60% { transform: scale(1.04); }
  100% { transform: scale(1); }
}

.modal-enter-active, .modal-leave-active { transition: opacity 0.25s ease; }
.modal-enter-active .modal, .modal-leave-active .modal { transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1); }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .modal, .modal-leave-to .modal { transform: scale(0.85) translateY(20px); }
</style>

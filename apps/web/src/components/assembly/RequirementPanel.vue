<template>
  <div class="requirement-panel-overlay" @click.self="$emit('close')">
    <div class="requirement-panel">
      <div class="panel-header">
        <div class="panel-header-left">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>需求选型与性价比检测</span>
        </div>
        <button class="ghost close-btn" @click="$emit('close')" title="关闭">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div class="panel-body">
        <!-- 步骤1: 场景选择 -->
        <div class="section">
          <div class="section-title">
            <span class="step-badge">1</span>
            选择你的使用场景
          </div>
          <div class="scenario-list">
            <button
              v-for="scenario in scenarios"
              :key="scenario.id"
              class="scenario-card"
              :class="{ active: store.selectedScenarioId === scenario.id }"
              :style="{ '--scenario-color': scenario.color }"
              @click="store.selectScenario(scenario.id)"
            >
              <div class="scenario-icon" :style="{ background: scenario.color + '18' }">
                <svg v-if="scenario.icon === 'cube'" width="22" height="22" viewBox="0 0 24 24" fill="none" :stroke="scenario.color" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="21 16 12 21 3 16 3 8 12 3 21 8 21 16" />
                  <line x1="12" y1="21" x2="12" y2="8" />
                  <line x1="3" y1="8" x2="21" y2="8" />
                </svg>
                <svg v-else-if="scenario.icon === 'video'" width="22" height="22" viewBox="0 0 24 24" fill="none" :stroke="scenario.color" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" />
                </svg>
                <svg v-else-if="scenario.icon === 'code'" width="22" height="22" viewBox="0 0 24 24" fill="none" :stroke="scenario.color" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
                <svg v-else-if="scenario.icon === 'gamepad'" width="22" height="22" viewBox="0 0 24 24" fill="none" :stroke="scenario.color" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="6" y1="12" x2="10" y2="12" />
                  <line x1="8" y1="10" x2="8" y2="14" />
                  <line x1="15" y1="13" x2="15.01" y2="13" />
                  <line x1="18" y1="11" x2="18.01" y2="11" />
                  <rect x="2" y="6" width="20" height="12" rx="2" />
                </svg>
              </div>
              <div class="scenario-info">
                <div class="scenario-name">{{ scenario.title }}</div>
                <div class="scenario-softwares">{{ scenario.softwares.slice(0, 3).join(" · ") }}</div>
              </div>
            </button>
          </div>
        </div>

        <!-- 场景详情（选中后显示） -->
        <Transition name="fade">
          <div v-if="store.selectedScenario" class="section scenario-detail">
            <div class="detail-profile">
              <div class="detail-icon" :style="{ background: store.selectedScenario.color + '15', color: store.selectedScenario.color }">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div class="detail-text">
                <div class="detail-title">用户画像</div>
                <div class="detail-desc">{{ store.selectedScenario.userProfile }}</div>
              </div>
            </div>
            <div class="detail-tags">
              <span
                v-for="need in store.selectedScenario.hardwareNeeds"
                :key="need"
                class="need-tag"
                :style="{ borderColor: store.selectedScenario.color + '40', color: store.selectedScenario.color }"
              >{{ need }}</span>
            </div>
          </div>
        </Transition>

        <!-- 步骤2: 硬件选配 -->
        <Transition name="fade">
          <div v-if="store.selectedScenarioId" class="section">
            <div class="section-title">
              <span class="step-badge">2</span>
              自行选配硬件
              <span class="muted text-sm" style="margin-left: 8px;">— 点击型号标签切换选中</span>
            </div>

            <div v-for="cat in categories" :key="cat.key" class="part-row">
              <div class="part-row-label">
                <span class="part-cat-dot" :style="{ background: cat.color }"></span>
                {{ cat.label }}
              </div>
              <div class="part-options">
                <button
                  v-for="part in getPartsForScenario(cat.key)"
                  :key="part.id"
                  class="part-chip"
                  :class="{ selected: store.selectedParts[cat.key] === part.id }"
                  :style="{
                    '--chip-color': part.color,
                    '--chip-selected': store.selectedScenario ? store.selectedScenario.color : '#2563eb'
                  }"
                  :title="part.fullName + ' - ' + Object.values(part.specs).join(' | ')"
                  @click="store.selectPart(cat.key, part.id)"
                >
                  <span class="chip-name">{{ part.fullName }}</span>
                  <span class="chip-price">¥{{ part.price.toLocaleString() }}</span>
                </button>
              </div>
            </div>

            <!-- 总价 -->
            <div class="total-price-row">
              <span>已选配置总价：</span>
              <span class="total-price">¥{{ store.selectedTotalPrice.toLocaleString() }}</span>
            </div>

            <!-- 步骤3: 检测按钮 -->
            <div class="evaluate-row">
              <button
                class="btn-evaluate"
                :class="{ disabled: !store.allPartsSelected }"
                :disabled="!store.allPartsSelected"
                @click="store.runEvaluation()"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                检测配置性价比
              </button>
              <span v-if="!store.allPartsSelected" class="muted text-sm">
                请先为所有类别选择硬件
              </span>
            </div>
          </div>
        </Transition>

        <!-- 检测结果 -->
        <Transition name="fade">
          <div v-if="store.evaluationReport" class="section result-section">
            <div class="section-title">
              <span class="step-badge done">✓</span>
              性价比检测报告
            </div>

            <!-- 综合评分 -->
            <div class="score-overview">
              <div class="big-score" :class="scoreClass">
                <span class="score-num">{{ store.evaluationReport.totalScore }}</span>
                <span class="score-max">/100</span>
              </div>
              <div class="score-dims">
                <div v-for="dim in dims" :key="dim.key" class="dim-bar-row">
                  <span class="dim-label">{{ dim.label }}</span>
                  <div class="dim-bar-bg">
                    <div
                      class="dim-bar-fill"
                      :style="{ width: (dimData(dim.key).score / dimData(dim.key).max * 100) + '%', background: dim.color }"
                    ></div>
                  </div>
                  <span class="dim-score">{{ dimData(dim.key).score }}/{{ dimData(dim.key).max }}</span>
                </div>
              </div>
            </div>

            <!-- 逐项评价 -->
            <div class="feedback-list">
              <div
                v-for="(item, i) in store.evaluationReport.items"
                :key="i"
                class="feedback-item"
                :class="item.level"
              >
                <div class="feedback-dot" :class="item.level"></div>
                {{ item.message }}
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAssemblyStore } from "../../stores/assembly";
import { SCENARIOS, PARTS_BY_CATEGORY, type PartCategory } from "../../data/requirements";

defineEmits<{ close: [] }>();

const store = useAssemblyStore();

const scenarios = SCENARIOS;

const categories: Array<{ key: PartCategory; label: string; color: string }> = [
  { key: "cpu", label: "CPU", color: "#fbbf24" },
  { key: "motherboard", label: "主板", color: "#64748b" },
  { key: "gpu", label: "显卡", color: "#10b981" },
  { key: "ram", label: "内存", color: "#06b6d4" },
  { key: "storage", label: "硬盘", color: "#0ea5e9" },
  { key: "psu", label: "电源", color: "#8b5cf6" }
];

function getPartsForScenario(cat: PartCategory) {
  if (!store.selectedScenarioId) return [];
  return PARTS_BY_CATEGORY[cat].filter((p) =>
    p.suitableFor.includes(store.selectedScenarioId!)
  );
}

const scoreClass = computed(() => {
  const s = store.evaluationReport?.totalScore ?? 0;
  if (s >= 80) return "score-excellent";
  if (s >= 60) return "score-good";
  if (s >= 40) return "score-fair";
  return "score-poor";
});

const dims = [
  { key: "fitness" as const, label: "场景贴合度", color: "linear-gradient(135deg, #2563eb, #06b6d4)" },
  { key: "balance" as const, label: "性能均衡", color: "linear-gradient(135deg, #16a34a, #10b981)" },
  { key: "value" as const, label: "性价比", color: "linear-gradient(135deg, #ea580c, #f59e0b)" },
  { key: "power" as const, label: "电源匹配", color: "linear-gradient(135deg, #7c3aed, #a855f7)" }
];

function dimData(key: "fitness" | "balance" | "value" | "power") {
  return store.evaluationReport!.dimensions[key];
}
</script>

<style scoped>
.requirement-panel-overlay {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12px;
  background: rgba(15, 23, 42, 0.3);
  backdrop-filter: blur(2px);
}

.requirement-panel {
  width: 94%;
  max-width: 1060px;
  max-height: 85vh;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.2), 0 0 0 1px rgba(226, 232, 240, 0.8);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: panel-enter 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes panel-enter {
  from { opacity: 0; transform: translateY(-20px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(135deg, #f8fafc, #f1f5f9);
  flex-shrink: 0;
}

.panel-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
}

.close-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: #94a3b8;
}
.close-btn:hover { background: #e2e8f0; color: #475569; }

.panel-body {
  padding: 16px 20px 20px;
  overflow-y: auto;
  flex: 1;
}

.section { margin-bottom: 18px; }
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 12px;
}

.step-badge {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2563eb, #06b6d4);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.step-badge.done { background: linear-gradient(135deg, #16a54a, #10b981); }

/* 场景卡片 */
.scenario-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.scenario-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1.5px solid #e2e8f0;
  background: #fafbfc;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  color: inherit;
  font: inherit;
}
.scenario-card:hover {
  border-color: var(--scenario-color);
  background: color-mix(in srgb, var(--scenario-color) 4%, #fff);
  transform: translateY(-1px);
}
.scenario-card.active {
  border-color: var(--scenario-color);
  background: color-mix(in srgb, var(--scenario-color) 8%, #fff);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--scenario-color) 25%, transparent);
}

.scenario-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.scenario-info { min-width: 0; }
.scenario-name { font-size: 13px; font-weight: 700; color: #1e293b; margin-bottom: 2px; }
.scenario-softwares { font-size: 11px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 场景详情 */
.scenario-detail {
  background: #f8fafc;
  border-radius: 12px;
  padding: 14px 16px;
  border: 1px solid #e2e8f0;
}

.detail-profile {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}
.detail-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.detail-title { font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 2px; }
.detail-desc { font-size: 12.5px; color: #64748b; line-height: 1.5; }

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.need-tag {
  font-size: 11.5px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid;
  background: rgba(255,255,255,0.6);
}

/* 硬件选配行 */
.part-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 10px;
  padding: 8px 0;
  border-bottom: 1px solid #f1f5f9;
}
.part-row:last-child { border-bottom: none; }

.part-row-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 700;
  color: #334155;
  min-width: 48px;
  padding-top: 4px;
}

.part-cat-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.part-options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1;
}

.part-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 8px;
  border: 1.5px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
  transition: all 0.15s ease;
  font-size: 12px;
  color: #334155;
}
.part-chip:hover {
  border-color: var(--chip-color);
  background: color-mix(in srgb, var(--chip-color) 5%, #fff);
}
.part-chip.selected {
  border-color: var(--chip-selected);
  background: color-mix(in srgb, var(--chip-selected) 10%, #fff);
  box-shadow: 0 0 0 1px var(--chip-selected);
  font-weight: 600;
}

.chip-name { white-space: nowrap; }
.chip-price {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 500;
}
.part-chip.selected .chip-price { color: var(--chip-selected); }

/* 总价 */
.total-price-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
  padding: 10px 0;
  font-size: 14px;
  color: #475569;
}
.total-price {
  font-size: 18px;
  font-weight: 800;
  background: linear-gradient(135deg, #2563eb, #06b6d4);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* 检测按钮 */
.evaluate-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 6px;
}

.btn-evaluate {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 24px;
  border-radius: 12px;
  border: none;
  background: linear-gradient(135deg, #2563eb, #06b6d4);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 14px rgba(37, 99, 235, 0.3);
}
.btn-evaluate:hover:not(.disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(37, 99, 235, 0.4);
}
.btn-evaluate.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}

/* 检测结果 */
.result-section {
  background: linear-gradient(135deg, #f8fafc, #f1f5f9);
  border-radius: 14px;
  padding: 16px;
  border: 1px solid #e2e8f0;
  margin-top: 12px;
}

.score-overview {
  display: flex;
  gap: 24px;
  align-items: center;
  margin-bottom: 14px;
}

.big-score {
  display: flex;
  align-items: baseline;
  gap: 2px;
  flex-shrink: 0;
}
.score-num {
  font-size: 42px;
  font-weight: 900;
  line-height: 1;
}
.score-max {
  font-size: 14px;
  font-weight: 600;
  color: #94a3b8;
}
.score-excellent .score-num { background: linear-gradient(135deg, #16a34a, #10b981); -webkit-background-clip: text; background-clip: text; color: transparent; }
.score-good .score-num { background: linear-gradient(135deg, #2563eb, #06b6d4); -webkit-background-clip: text; background-clip: text; color: transparent; }
.score-fair .score-num { background: linear-gradient(135deg, #ea580c, #f59e0b); -webkit-background-clip: text; background-clip: text; color: transparent; }
.score-poor .score-num { color: #ef4444; }

.score-dims { flex: 1; display: grid; gap: 6px; }

.dim-bar-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.dim-label { min-width: 68px; color: #475569; font-weight: 500; }
.dim-bar-bg {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
}
.dim-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.dim-score { min-width: 40px; text-align: right; color: #64748b; font-weight: 600; }

.feedback-list { display: grid; gap: 6px; }
.feedback-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12.5px;
  padding: 8px 12px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #e2e8f0;
  line-height: 1.45;
}
.feedback-item.success { border-color: #bbf7d0; background: #f0fdf4; color: #166534; }
.feedback-item.warning { border-color: #fde68a; background: #fffbeb; color: #92400e; }
.feedback-item.error { border-color: #fecaca; background: #fef2f2; color: #991b1b; }

.feedback-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 3px;
}
.feedback-dot.success { background: #16a34a; }
.feedback-dot.warning { background: #f59e0b; }
.feedback-dot.error { background: #ef4444; }

/* 过渡动画 */
.fade-enter-active, .fade-leave-active { transition: all 0.25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
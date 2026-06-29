<template>
  <AppShell>
    <div class="row-between" style="margin-bottom: 20px;">
      <h1>任务列表</h1>
      <RouterLink to="/"><button class="secondary">← 返回课程</button></RouterLink>
    </div>

    <div v-if="loading" class="grid">
      <div v-for="i in 2" :key="i" class="card" style="height: 120px;">
        <div class="skeleton" style="height: 20px; width: 70%; margin-bottom: 12px;"></div>
        <div class="skeleton" style="height: 14px; width: 50%;"></div>
      </div>
    </div>
    <div v-else-if="!tasks.length" class="empty-state">
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="10" y="12" width="44" height="40" rx="4"/>
        <line x1="22" y1="28" x2="42" y2="28"/>
        <line x1="22" y1="36" x2="36" y2="36"/>
        <circle cx="46" cy="46" r="10" fill="#f0f2f5" stroke="none"/>
        <line x1="46" y1="42" x2="46" y2="50" stroke="#64748b" stroke-width="2"/>
        <line x1="42" y1="46" x2="50" y2="46" stroke="#64748b" stroke-width="2"/>
      </svg>
      <h3>暂无任务</h3>
      <p>该课程还没有发布任务</p>
    </div>
    <div v-else class="grid">
      <TransitionGroup name="slide">
        <article v-for="task in tasks" :key="task.id" class="card task-card">
          <div class="card-header">
            <h2 class="card-title">{{ task.title }}</h2>
            <div class="row" style="gap: 6px;">
              <span class="tag" :class="task.type === 'assembly' ? 'tag-blue' : 'tag-orange'">
                {{ task.type === "assembly" ? "装机" : "网络" }}
              </span>
              <span class="tag" :class="task.mode === 'practice' ? 'tag-green' : 'tag-red'">
                {{ task.mode === "practice" ? "练习" : "测评" }}
              </span>
            </div>
          </div>
          <p class="muted" style="margin-bottom: 14px;">
            状态：<span :style="{ color: task.status === 'published' ? '#16a34a' : '#64748b' }">
              {{ task.status === "published" ? "已发布" : "草稿" }}
            </span>
          </p>
          <RouterLink :to="`/tasks/${task.id}`"><button>开始任务</button></RouterLink>
        </article>
      </TransitionGroup>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import AppShell from "../components/AppShell.vue";
import { api, type TaskSummary } from "../services/api";

const route = useRoute();
const tasks = ref<TaskSummary[]>([]);
const loading = ref(true);

onMounted(async () => {
  tasks.value = await api<TaskSummary[]>(`/courses/${route.params.courseId}/tasks`);
  loading.value = false;
});
</script>

<style scoped>
.task-card {
  display: grid;
  gap: 8px;
  transition: transform var(--transition), box-shadow var(--transition);
}

.task-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
</style>

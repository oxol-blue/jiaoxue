<template>
  <AppShell>
    <div class="row-between" style="margin-bottom: 20px;">
      <h1>我的课程</h1>
      <button v-if="auth.user?.role === 'teacher'" @click="createDemoCourse">+ 新建课程</button>
    </div>

    <div v-if="loading" class="grid">
      <div v-for="i in 3" :key="i" class="card" style="height: 140px;">
        <div class="skeleton" style="height: 20px; width: 60%; margin-bottom: 12px;"></div>
        <div class="skeleton" style="height: 14px; width: 80%; margin-bottom: 8px;"></div>
        <div class="skeleton" style="height: 14px; width: 40%;"></div>
      </div>
    </div>
    <div v-else-if="!courses.length" class="empty-state">
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="8" y="16" width="48" height="36" rx="4"/>
        <line x1="24" y1="12" x2="40" y2="12"/>
        <line x1="32" y1="12" x2="32" y2="16"/>
        <line x1="20" y1="28" x2="44" y2="28"/>
        <line x1="20" y1="36" x2="36" y2="36"/>
      </svg>
      <h3>还没有课程</h3>
      <p>老师可以创建新课程来开始教学</p>
    </div>
    <div v-else class="grid">
      <TransitionGroup name="slide">
        <article v-for="course in courses" :key="course.id" class="card course-card">
          <div class="card-header">
            <h2 class="card-title">{{ course.name }}</h2>
            <span class="tag tag-blue">{{ course.tasks?.length || 0 }} 个任务</span>
          </div>
          <p class="muted" style="margin-bottom: 16px;">{{ course.description }}</p>
          <RouterLink :to="`/courses/${course.id}/tasks`">
            <button>进入课程</button>
          </RouterLink>
        </article>
      </TransitionGroup>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import AppShell from "../components/AppShell.vue";
import { api, type Course } from "../services/api";
import { useAuthStore } from "../stores/auth";

const auth = useAuthStore();
const courses = ref<Course[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  courses.value = await api<Course[]>("/courses");
  loading.value = false;
}

async function createDemoCourse() {
  await api<Course>("/courses", {
    method: "POST",
    body: JSON.stringify({ name: "新建模拟课程", description: "用于装机与网络基础练习" }),
  });
  await load();
}

onMounted(load);
</script>

<style scoped>
.course-card {
  display: grid;
  gap: 8px;
  cursor: pointer;
  transition: transform var(--transition), box-shadow var(--transition);
}

.course-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
</style>

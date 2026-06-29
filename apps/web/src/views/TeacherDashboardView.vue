<template>
  <AppShell>
    <div class="row-between" style="margin-bottom: 20px;">
      <h1>教师看板</h1>
      <RouterLink to="/"><button class="secondary">← 返回课程</button></RouterLink>
    </div>

    <div class="grid">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">课程</h2>
        </div>
        <div class="tool-list">
          <button
            v-for="course in courses"
            :key="course.id"
            class="secondary"
            :style="selectedCourseId === course.id ? { borderColor: '#2563eb', background: '#eff6ff' } : {}"
            @click="selectCourse(course.id)"
          >
            {{ course.name }}
          </button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">任务</h2>
        </div>
        <div class="tool-list">
          <button
            v-for="task in tasks"
            :key="task.id"
            class="secondary"
            :style="selectedTaskId === task.id ? { borderColor: '#2563eb', background: '#eff6ff' } : {}"
            @click="selectTask(task.id)"
          >
            {{ task.title }}
          </button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">提交结果</h2>
        </div>
        <div v-if="!submissions.length" class="muted" style="text-align: center; padding: 24px 0;">
          暂无提交
        </div>
        <div v-for="submission in submissions" :key="submission.id" class="submission">
          <div class="submission-left">
            <strong>{{ submission.student?.name }}</strong>
            <span class="muted text-sm">{{ new Date(submission.submittedAt).toLocaleString() }}</span>
          </div>
          <div class="submission-right">
            <span
              class="tag"
              :class="submission.score === 100 ? 'tag-green' : submission.score >= 60 ? 'tag-orange' : 'tag-red'"
            >
              {{ submission.score }} 分
            </span>
          </div>
        </div>
      </section>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import AppShell from "../components/AppShell.vue";
import { api, type Course, type Submission, type TaskSummary } from "../services/api";

const courses = ref<Course[]>([]);
const tasks = ref<TaskSummary[]>([]);
const submissions = ref<Submission[]>([]);
const selectedCourseId = ref<number>();
const selectedTaskId = ref<number>();

async function selectCourse(courseId: number) {
  selectedCourseId.value = courseId;
  tasks.value = await api<TaskSummary[]>(`/courses/${courseId}/tasks`);
  submissions.value = [];
  selectedTaskId.value = undefined;
}

async function selectTask(taskId: number) {
  selectedTaskId.value = taskId;
  submissions.value = await api<Submission[]>(`/tasks/${taskId}/submissions`);
}

onMounted(async () => {
  courses.value = await api<Course[]>("/courses");
  if (courses.value[0]) {
    await selectCourse(courses.value[0].id);
  }
});
</script>

<style scoped>
.submission {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
  padding: 12px 0;
}

.submission:last-child {
  border-bottom: 0;
}

.submission-left {
  display: grid;
  gap: 2px;
}

.submission-right {
  flex-shrink: 0;
}
</style>

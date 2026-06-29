<template>
  <AppShell>
    <div v-if="loading" class="grid">
      <div class="card" style="height: 80px;">
        <div class="skeleton" style="height: 20px; width: 50%;"></div>
      </div>
    </div>
    <template v-else-if="task">
      <AssemblyWorkbench
        v-if="task.type === 'assembly'"
        :key="task.id"
        @submit="submit"
        @back="goBack"
      />
      <NetworkCanvas
        v-else
        :assets="assets"
        :task="task"
        @submit="submit"
      />

      <Transition name="slide">
        <section v-if="submission" class="card result">
          <div class="score-ring" style="margin-bottom: 16px;">
            <div class="score-circle" :class="scoreClass">{{ submission.score }}</div>
            <div>
              <h2 style="margin: 0 0 4px;">提交结果</h2>
              <p class="muted">{{ submission.score === 100 ? "全部正确" : "部分需要修正" }}</p>
            </div>
          </div>
          <div class="feedback">
            <div v-for="item in normalizedFeedback" :key="item.message" class="feedback-item" :class="item.level">
              <div class="feedback-dot" :class="item.level"></div>
              {{ item.message }}
            </div>
          </div>
        </section>
      </Transition>
    </template>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import AppShell from "../components/AppShell.vue";
import AssemblyWorkbench, { type SubmissionPayload } from "../components/assembly/AssemblyWorkbench.vue";
import NetworkCanvas from "../components/NetworkCanvas.vue";
import { api, type Asset, type FeedbackItem, type Submission, type TaskDetail } from "../services/api";

const route = useRoute();
const router = useRouter();
const loading = ref(true);
const task = ref<TaskDetail>();
const assets = ref<Asset[]>([]);
const submission = ref<Submission>();

const normalizedFeedback = computed<FeedbackItem[]>(() => {
  if (!submission.value) return [];
  if (submission.value.feedback) return submission.value.feedback;
  return submission.value.feedbackJson ? JSON.parse(submission.value.feedbackJson) : [];
});

const scoreClass = computed(() => {
  const s = submission.value?.score ?? 0;
  if (s === 100) return "perfect";
  if (s >= 70) return "good";
  if (s >= 40) return "fair";
  return "poor";
});

async function submit(payload: SubmissionPayload | unknown) {
  if (!task.value) return;
  submission.value = await api<Submission>(`/tasks/${task.value.id}/submissions`, {
    method: "POST",
    body: JSON.stringify({ state: payload })
  });
}

function goBack() {
  if (task.value) router.push(`/courses/${task.value.courseId}/tasks`);
}

onMounted(async () => {
  task.value = await api<TaskDetail>(`/tasks/${route.params.taskId}`);
  assets.value = await api<Asset[]>(`/assets?type=${task.value.type}`);
  loading.value = false;
});
</script>

<style scoped>
.result { margin-top: 20px; }
</style>

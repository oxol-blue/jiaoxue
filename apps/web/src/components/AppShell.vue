<template>
  <div class="page">
    <header class="topbar">
      <div class="topbar-left">
        <RouterLink to="/" class="brand">
          计算机<span class="brand-accent">模拟教学</span>平台
        </RouterLink>
        <nav class="topbar-nav">
          <RouterLink to="/">课程</RouterLink>
          <RouterLink v-if="auth.user?.role === 'teacher'" to="/teacher">教师看板</RouterLink>
        </nav>
      </div>
      <div class="topbar-right">
        <div v-if="auth.user" class="user-badge">
          <div
            class="user-avatar"
            :style="{ background: auth.user.role === 'teacher' ? '#2563eb' : '#16a34a' }"
          >
            {{ auth.user.name.charAt(0) }}
          </div>
          <span>{{ auth.user.name }}</span>
          <span class="tag" :class="auth.user.role === 'teacher' ? 'tag-blue' : 'tag-green'">
            {{ roleLabel }}
          </span>
        </div>
        <button class="ghost" @click="logout">退出</button>
      </div>
    </header>
    <Transition name="slide" mode="out-in">
      <main class="content" :key="$route.fullPath">
        <slot />
      </main>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth";

const auth = useAuthStore();
const router = useRouter();
const roleLabel = computed(() => (auth.user?.role === "teacher" ? "老师" : "学生"));

function logout() {
  auth.logout();
  router.push("/login");
}
</script>

<template>
  <div class="login-page">
    <div class="login-bg"></div>
    <form class="login-card" @submit.prevent="submit">
      <div class="login-header">
        <div class="login-logo">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="10" fill="#2563eb"/>
            <path d="M12 12h6v6h-6zM22 12h6v6h-6zM12 22h6v6h-6zM22 22h6v6h-6z" fill="#fff" opacity="0.9"/>
          </svg>
        </div>
        <h1>计算机模拟教学平台</h1>
        <p class="muted">使用课堂账号登录后进入装机和网络模拟任务</p>
      </div>
      <div class="login-fields">
        <label>
          账号
          <input v-model="username" autocomplete="username" placeholder="输入教师或学生账号" />
        </label>
        <label>
          密码
          <input v-model="password" type="password" autocomplete="current-password" placeholder="输入密码" />
        </label>
      </div>
      <Transition name="fade">
        <p v-if="error" class="error">{{ error }}</p>
      </Transition>
      <button class="login-btn" :disabled="loading">
        <span v-if="loading" class="spinner"></span>
        {{ loading ? "登录中..." : "登录" }}
      </button>
      <div class="login-hint">
        <div><strong>老师：</strong>teacher1 / 123456</div>
        <div><strong>学生：</strong>student1 / 123456</div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth";

const auth = useAuthStore();
const router = useRouter();
const username = ref("teacher1");
const password = ref("123456");
const loading = ref(false);
const error = ref("");

async function submit() {
  loading.value = true;
  error.value = "";
  try {
    await auth.login(username.value, password.value);
    router.push("/");
  } catch (err) {
    error.value = err instanceof Error ? err.message : "登录失败";
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  display: grid;
  place-items: center;
  min-height: 100vh;
  position: relative;
  overflow: hidden;
}

.login-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #1e3a5f 0%, #2563eb 50%, #1d4ed8 100%);
  z-index: 0;
}

.login-bg::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 20% 50%, rgba(255,255,255,0.08) 0%, transparent 60%),
              radial-gradient(ellipse at 80% 20%, rgba(255,255,255,0.05) 0%, transparent 50%);
}

.login-card {
  display: grid;
  width: min(420px, calc(100vw - 32px));
  gap: 20px;
  border-radius: 12px;
  background: rgba(255,255,255,0.97);
  padding: 36px 32px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.15);
  position: relative;
  z-index: 1;
  backdrop-filter: blur(4px);
}

.login-header {
  text-align: center;
  display: grid;
  gap: 8px;
}

.login-logo {
  display: flex;
  justify-content: center;
  margin-bottom: 4px;
}

.login-fields {
  display: grid;
  gap: 14px;
}

.login-btn {
  width: 100%;
  justify-content: center;
  padding: 11px;
  font-size: 15px;
  border-radius: 8px;
}

.login-hint {
  border-radius: 8px;
  background: #f8fafc;
  color: #475569;
  line-height: 1.8;
  padding: 12px 14px;
  font-size: 13px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

h1 {
  margin: 0;
  font-size: 22px;
  color: #1e293b;
}

label {
  display: grid;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  color: #334155;
}

.error {
  margin: 0;
  color: #dc2626;
  font-size: 14px;
  text-align: center;
}

@media (max-width: 480px) {
  .login-card {
    padding: 28px 20px;
  }
}
</style>

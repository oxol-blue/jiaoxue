<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div v-if="open" class="dialog-overlay" @click.self="emit('cancel')">
        <div class="dialog glass-panel-strong">
          <div class="dialog-icon" :class="variant">
            <svg v-if="variant === 'warning'" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <svg v-else width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h3>{{ title }}</h3>
          <p>{{ message }}</p>
          <div class="actions">
            <button class="secondary" @click="emit('cancel')">{{ cancelText }}</button>
            <button :class="variant === 'warning' ? 'danger' : 'primary'" @click="emit('confirm')">{{ confirmText }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "warning" | "info";
}>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();
</script>

<style scoped>
.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(4px);
  z-index: 2000;
  display: flex; align-items: center; justify-content: center;
  padding: 20px;
}
.dialog {
  width: min(420px, 100%);
  padding: 28px;
  text-align: center;
  display: grid;
  gap: 12px;
  justify-items: center;
}
.dialog-icon {
  width: 56px; height: 56px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
}
.dialog-icon.warning { background: #fef3c7; color: #d97706; }
.dialog-icon.info { background: #dbeafe; color: var(--primary); }
h3 { font-size: 18px; font-weight: 700; margin: 0; }
p { font-size: 14px; color: var(--text-secondary); margin: 0; line-height: 1.6; }
.actions { display: flex; gap: 10px; margin-top: 8px; width: 100%; }
.actions button { flex: 1; justify-content: center; }
button.primary { background: var(--primary-grad); box-shadow: 0 6px 16px rgba(37, 99, 235, 0.32); }

.dialog-enter-active, .dialog-leave-active { transition: opacity 0.2s ease; }
.dialog-enter-from, .dialog-leave-to { opacity: 0; }
.dialog-enter-active .dialog, .dialog-leave-active .dialog { transition: transform 0.2s ease; }
.dialog-enter-from .dialog, .dialog-leave-to .dialog { transform: scale(0.95); }
</style>

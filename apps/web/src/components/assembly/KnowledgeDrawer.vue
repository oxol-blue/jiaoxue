<template>
  <Teleport to="body">
    <Transition name="drawer">
      <aside v-if="open" class="knowledge-drawer glass-panel-strong" @click.stop>
        <header>
          <div>
            <h2>{{ doc?.title }}</h2>
            <p class="muted text-sm">{{ doc?.subtitle }}</p>
          </div>
          <button class="ghost" @click="emit('close')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>
        <hr />
        <div class="sections">
          <template v-for="(s, i) in doc?.sections" :key="i">
            <h3 v-if="s.type === 'heading'">{{ s.content }}</h3>
            <p v-else-if="s.type === 'paragraph'">{{ s.content }}</p>
            <ul v-else-if="s.type === 'list'">
              <li v-for="(it, j) in s.items" :key="j">{{ it }}</li>
            </ul>
            <div v-else-if="s.type === 'warning'" class="callout warning">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>{{ s.content }}</span>
            </div>
            <div v-else-if="s.type === 'tip'" class="callout tip">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>{{ s.content }}</span>
            </div>
          </template>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { KNOWLEDGE_BY_ID } from "../../data/knowledge";
import type { PartDef } from "../three/types";

const props = defineProps<{
  open: boolean;
  part: PartDef | null;
}>();
const emit = defineEmits<{ close: [] }>();

const doc = computed(() => (props.part ? KNOWLEDGE_BY_ID[props.part.knowledgeId] : null));
</script>

<style scoped>
.knowledge-drawer {
  position: fixed;
  top: 0; right: 0; bottom: 0;
  width: min(420px, 90vw);
  z-index: 1000;
  padding: 22px;
  overflow-y: auto;
  display: grid;
  grid-template-rows: auto auto 1fr;
  gap: 16px;
}
header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
h2 { font-size: 18px; font-weight: 700; margin: 0 0 4px; }
h3 { font-size: 14px; font-weight: 600; color: var(--primary); margin-top: 14px; }
p, ul { font-size: 13px; line-height: 1.7; color: var(--text); }
ul { padding-left: 18px; }
li { margin-bottom: 4px; }

.callout {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.6;
}
.callout.warning { background: #fef3c7; color: #92400e; border-left: 3px solid var(--warning); }
.callout.tip { background: #dcfce7; color: #166534; border-left: 3px solid var(--success); }
.callout svg { flex-shrink: 0; margin-top: 2px; }

.drawer-enter-active, .drawer-leave-active { transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease; }
.drawer-enter-from, .drawer-leave-to { transform: translateX(100%); opacity: 0; }
</style>

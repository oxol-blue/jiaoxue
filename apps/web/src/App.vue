<template>
  <RouterView v-slot="{ Component }">
    <Transition name="fade" mode="out-in">
      <component :is="Component" />
    </Transition>
  </RouterView>
  <div id="toast-container" class="toast-container"></div>
</template>

<script setup lang="ts">
</script>

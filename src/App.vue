<script setup lang="ts">
import { ref } from "vue";
import { useRoute, RouterView } from "vue-router";

import Sidebar from "./components/layout/Sidebar.vue";
import Header from "./components/layout/Header.vue";

const route = useRoute();
const mobileSidebarOpen = ref(false);
</script>

<template>
  <RouterView v-if="route.path === '/login'" />

  <div v-else class="min-h-screen bg-slate-50">
    <Sidebar
      :mobile-open="mobileSidebarOpen"
      @close="mobileSidebarOpen = false"
    />

    <div class="min-h-screen lg:ml-72">
      <Header @toggle-sidebar="mobileSidebarOpen = !mobileSidebarOpen" />

      <main class="p-4 sm:p-6 lg:p-8">
        <RouterView />
      </main>
    </div>
  </div>
</template>

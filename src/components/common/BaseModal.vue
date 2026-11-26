<script setup lang="ts">
withDefaults(
  defineProps<{
    show: boolean;
    title?: string;
    maxWidth?: string;
  }>(),
  {
    maxWidth: "max-w-lg",
  }
);

const emit = defineEmits<{
  close: [];
}>();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4"
      @click.self="emit('close')"
    >
      <section
        class="max-h-[90vh] w-full overflow-y-auto rounded-xl bg-white shadow-xl"
        :class="maxWidth"
      >
        <header class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 class="text-base font-semibold text-slate-900">
            {{ title }}
          </h2>

          <button
            type="button"
            @click="emit('close')"
            class="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </header>

        <div class="p-5">
          <slot />
        </div>

        <footer
          v-if="$slots.footer"
          class="border-t border-slate-100 px-5 py-4"
        >
          <slot name="footer" />
        </footer>
      </section>
    </div>
  </Teleport>
</template>

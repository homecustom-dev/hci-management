
<script setup lang="ts">
withDefaults(
  defineProps<{
    show: boolean;
    title?: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "danger" | "primary";
  }>(),
  {
    title: "Konfirmasi",
    message: "Apakah Anda yakin ingin melanjutkan tindakan ini?",
    confirmText: "Ya, Lanjutkan",
    cancelText: "Batal",
    variant: "danger",
  }
);

const emit = defineEmits<{
  close: [];
  confirm: [];
}>();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div class="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
        <h3 class="text-base font-semibold text-slate-900">
          {{ title }}
        </h3>

        <p class="mt-2 text-sm leading-6 text-slate-500">
          {{ message }}
        </p>

        <div class="mt-6 flex justify-end gap-2">
          <button
            type="button"
            @click="emit('close')"
            class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            {{ cancelText }}
          </button>

          <button
            type="button"
            @click="emit('confirm')"
            class="rounded-lg px-3 py-2 text-xs font-semibold text-white"
            :class="variant === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'"
          >
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

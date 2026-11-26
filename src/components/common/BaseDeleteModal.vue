<script setup lang="ts">
import { Trash2 } from "lucide-vue-next";

const props = withDefaults(
  defineProps<{
    show: boolean;
    title?: string;
    description?: string;
    itemName?: string;
    itemCode?: string;
    loading?: boolean;
    confirmText?: string;
  }>(),
  {
    title: "Hapus Data",
    description: "Apakah Anda yakin ingin menghapus data berikut?",
    itemName: "",
    itemCode: "",
    loading: false,
    confirmText: "Hapus",
  }
);

const emit = defineEmits<{
  close: [];
  confirm: [];
}>();

function closeModal() {
  if (!props.loading) {
    emit("close");
  }
}
</script>

<template>
  <div
    v-if="show"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm"
    @click.self="closeModal"
  >
    <div class="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-xl">

      <!-- HEADER -->
      <div class="border-b border-slate-100 px-6 py-5">
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600"
          >
            <Trash2 :size="19" />
          </div>

          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              {{ title }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Konfirmasi tindakan
            </p>
          </div>
        </div>
      </div>

      <!-- CONTENT -->
      <div class="px-6 py-5">
        <p class="text-sm leading-6 text-slate-600">
          {{ description }}
        </p>

        <!-- DATA YANG AKAN DIHAPUS -->
        <div
          v-if="itemName || itemCode"
          class="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
        >
          <p
            v-if="itemName"
            class="font-semibold text-slate-800"
          >
            {{ itemName }}
          </p>

          <p
            v-if="itemCode"
            class="mt-1 text-xs text-slate-500"
          >
            {{ itemCode }}
          </p>
        </div>

        <!-- WARNING -->
        <div
          class="mt-4 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700"
        >
          Data yang dihapus tidak dapat digunakan kembali.
          Pastikan Anda sudah memeriksa data sebelum melanjutkan.
        </div>
      </div>

      <!-- FOOTER -->
      <div
        class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4"
      >
        <!-- BATAL -->
        <button
          type="button"
          :disabled="loading"
          @click="closeModal"
          class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Batal
        </button>

        <!-- HAPUS -->
        <button
          type="button"
          :disabled="loading"
          @click="emit('confirm')"
          class="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span
            v-if="loading"
            class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          />

          <Trash2
            v-else
            :size="15"
          />

          {{ loading ? "Menghapus..." : confirmText }}
        </button>
      </div>

    </div>
  </div>
</template>
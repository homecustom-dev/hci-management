<script setup lang="ts">
import { ref, watch } from "vue";
import { WalletCards, X } from "lucide-vue-next";

import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseButton from "@/components/common/BaseButton.vue";

interface Allowance {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

const props = withDefaults(
  defineProps<{
    show: boolean;
    allowance?: Allowance | null;
    loading?: boolean;
  }>(),
  {
    allowance: null,
    loading: false,
  }
);

const emit = defineEmits<{
  close: [];
  save: [payload: {
    name: string;
    is_active: boolean;
  }];
}>();

const errorMessage = ref("");

const form = ref({
  name: "",
  is_active: "active",
});

const statusOptions = [
  {
    value: "active",
    label: "Aktif",
  },
  {
    value: "inactive",
    label: "Nonaktif",
  },
];

function resetForm() {
  form.value = {
    name: "",
    is_active: "active",
  };

  errorMessage.value = "";
}

function loadAllowance() {
  if (!props.allowance) {
    resetForm();
    return;
  }

  form.value = {
    name: props.allowance.name || "",
    is_active: props.allowance.is_active ? "active" : "inactive",
  };

  errorMessage.value = "";
}

watch(
  () => props.show,
  (value) => {
    if (value) {
      loadAllowance();
    }
  }
);

watch(
  () => props.allowance,
  () => {
    if (props.show) {
      loadAllowance();
    }
  }
);

function validate() {
  if (!form.value.name.trim()) {
    errorMessage.value = "Nama tunjangan wajib diisi.";
    return false;
  }

  if (form.value.name.trim().length < 3) {
    errorMessage.value = "Nama tunjangan minimal 3 karakter.";
    return false;
  }

  return true;
}

function submit() {
  errorMessage.value = "";

  if (!validate()) {
    return;
  }

  emit("save", {
    name: form.value.name.trim(),
    is_active: form.value.is_active === "active",
  });
}
</script>

<template>
  <div
    v-if="show"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
    @click.self="!loading && emit('close')"
  >
    <div
      class="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl"
    >
      <!-- HEADER -->
      <div
        class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
      >
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <WalletCards :size="19" />
          </div>

          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              {{ allowance ? "Edit Tunjangan" : "Tambah Tunjangan" }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              {{
                allowance
                  ? "Perbarui informasi tunjangan."
                  : "Tambahkan jenis tunjangan baru."
              }}
            </p>
          </div>
        </div>

        <button
          type="button"
          :disabled="loading"
          @click="emit('close')"
          class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X :size="19" />
        </button>
      </div>

      <!-- BODY -->
      <div class="px-6 py-5">
        <!-- ERROR -->
        <div
          v-if="errorMessage"
          class="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ errorMessage }}
        </div>

        <div class="space-y-5">
          <!-- NAMA TUNJANGAN -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Nama Tunjangan
              <span class="text-red-500">*</span>
            </label>

            <input
              v-model="form.name"
              type="text"
              maxlength="255"
              placeholder="Contoh: Tunjangan Transport"
              :disabled="loading"
              class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-50"
              @keyup.enter="submit"
            />
          </div>

          <!-- STATUS -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Status
            </label>

            <BaseSelect
              v-model="form.is_active"
              :options="statusOptions"
              placeholder="Pilih status"
              :disabled="loading"
            />
          </div>
        </div>
      </div>

      <!-- FOOTER -->
      <div
        class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4"
      >
        <BaseButton
          variant="outline"
          :disabled="loading"
          @click="emit('close')"
        >
          Batal
        </BaseButton>

        <BaseButton
          :loading="loading"
          @click="submit"
        >
          {{ allowance ? "Simpan Perubahan" : "Simpan Tunjangan" }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>
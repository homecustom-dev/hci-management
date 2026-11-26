<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Plus, Trash2, X } from "lucide-vue-next";

import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseButton from "@/components/common/BaseButton.vue";

interface Position {
  id: number;
  code: string;
  name: string;
  department?: string | null;
  is_active?: boolean;
}

interface Allowance {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

interface SchemeAllowance {
  allowance_id: number;
  amount: number;
  allowance?: Allowance;
}

interface SalaryScheme {
  id: number;
  position_id: number;
  employment_status: "training" | "probation" | "active";
  basic_salary: number | string;
  allowances?: SchemeAllowance[];
}

interface FormAllowance {
  allowance_id: string;
  amount: number;
}

const props = withDefaults(
  defineProps<{
    show: boolean;
    scheme?: SalaryScheme | null;
    positions: Position[];
    allowances: Allowance[];
    defaultPositionId?: string;
    loading?: boolean;
  }>(),
  {
    scheme: null,
    defaultPositionId: "",
    loading: false,
  }
);

const emit = defineEmits<{
  close: [];
  save: [payload: any];
}>();

const errorMessage = ref("");

const form = ref({
  position_id: "",
  employment_status: "training" as
    | "training"
    | "probation"
    | "active",
  basic_salary: 0,
  allowances: [] as FormAllowance[],
});

const employmentOptions = [
  {
    value: "training",
    label: "Training",
  },
  {
    value: "probation",
    label: "Probation",
  },
  {
    value: "active",
    label: "Aktif",
  },
];

const positionOptions = computed(() =>
  props.positions
    .filter((item) => item.is_active !== false)
    .map((item) => ({
      value: String(item.id),
      label: `${item.code} - ${item.name}`,
    }))
);

const availableAllowances = computed(() => {
  const selectedIds = form.value.allowances.map(
    (item) => item.allowance_id
  );

  return props.allowances.filter(
    (item) =>
      item.is_active &&
      !selectedIds.includes(String(item.id))
  );
});

const totalAllowances = computed(() => {
  return form.value.allowances.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );
});

const totalSalary = computed(() => {
  return (
    Number(form.value.basic_salary || 0) +
    totalAllowances.value
  );
});

function formatRupiah(value: number | string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function resetForm() {
  form.value = {
    position_id:
      props.defaultPositionId ||
      String(props.positions[0]?.id || ""),

    employment_status: "training",

    basic_salary: 0,

    allowances: [],
  };

  errorMessage.value = "";
}

function loadScheme() {
  if (!props.scheme) {
    resetForm();
    return;
  }

  form.value = {
    position_id: String(props.scheme.position_id),

    employment_status:
      props.scheme.employment_status,

    basic_salary:
      Number(props.scheme.basic_salary || 0),

    allowances:
      (props.scheme.allowances || []).map((item) => ({
        allowance_id: String(item.allowance_id),
        amount: Number(item.amount || 0),
      })),
  };

  errorMessage.value = "";
}

watch(
  () => props.show,
  (value) => {
    if (value) {
      loadScheme();
    }
  }
);

watch(
  () => props.scheme,
  () => {
    if (props.show) {
      loadScheme();
    }
  }
);

function addAllowance() {
  const firstAvailable =
    availableAllowances.value[0];

  if (!firstAvailable) return;

  form.value.allowances.push({
    allowance_id: String(firstAvailable.id),
    amount: 0,
  });
}

function removeAllowance(index: number) {
  form.value.allowances.splice(index, 1);
}

function getAllowanceOptions(currentId: string) {
  const selectedOtherIds = form.value.allowances
    .filter(
      (_, index) =>
        form.value.allowances[index].allowance_id !== currentId
    )
    .map((item) => item.allowance_id);

  return props.allowances
    .filter(
      (item) =>
        item.is_active &&
        (!selectedOtherIds.includes(String(item.id)) ||
          String(item.id) === currentId)
    )
    .map((item) => ({
      value: String(item.id),
      label: `${item.code} - ${item.name}`,
    }));
}

function validate() {
  if (!form.value.position_id) {
    errorMessage.value = "Jabatan wajib dipilih.";
    return false;
  }

  if (!form.value.basic_salary) {
    errorMessage.value = "Gaji pokok wajib diisi.";
    return false;
  }

  for (const item of form.value.allowances) {
    if (!item.allowance_id) {
      errorMessage.value =
        "Jenis tunjangan wajib dipilih.";
      return false;
    }

    if (Number(item.amount) < 0) {
      errorMessage.value =
        "Nominal tunjangan tidak boleh negatif.";
      return false;
    }
  }

  return true;
}

function submit() {
  errorMessage.value = "";

  if (!validate()) return;

  emit("save", {
    position_id: Number(form.value.position_id),

    employment_status:
      form.value.employment_status,

    basic_salary:
      Number(form.value.basic_salary || 0),

    allowances:
      form.value.allowances.map((item) => ({
        allowance_id: Number(item.allowance_id),
        amount: Number(item.amount || 0),
      })),
  });
}
</script>

<template>
  <div
    v-if="show"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
  >
    <div
      class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
    >
      <!-- HEADER -->
      <div
        class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
      >
        <div>
          <h2 class="text-lg font-semibold text-slate-800">
            {{ scheme ? "Edit Skema Gaji" : "Tambah Skema Gaji" }}
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Atur gaji pokok dan tunjangan berdasarkan jabatan.
          </p>
        </div>

        <button
          type="button"
          @click="emit('close')"
          class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X :size="19" />
        </button>
      </div>

      <!-- BODY -->
      <div class="overflow-y-auto px-6 py-5">
        <!-- ERROR -->
        <div
          v-if="errorMessage"
          class="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ errorMessage }}
        </div>

        <div class="space-y-5">
          <!-- JABATAN -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Jabatan
            </label>

            <BaseSelect
              v-model="form.position_id"
              :options="positionOptions"
              placeholder="Pilih jabatan"
            />
          </div>

          <!-- STATUS -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Status Kerja
            </label>

            <BaseSelect
              v-model="form.employment_status"
              :options="employmentOptions"
              placeholder="Pilih status kerja"
            />
          </div>

          <!-- GAJI POKOK -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Gaji Pokok
            </label>

            <div class="relative">
              <span
                class="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
              >
                Rp
              </span>

              <input
                v-model.number="form.basic_salary"
                type="number"
                min="0"
                class="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
                placeholder="0"
              />
            </div>
          </div>

          <!-- TUNJANGAN -->
          <div
            class="rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <div
              class="mb-4 flex items-center justify-between"
            >
              <div>
                <h3
                  class="text-sm font-semibold text-slate-800"
                >
                  Tunjangan
                </h3>

                <p class="mt-1 text-xs text-slate-500">
                  Tambahkan tunjangan yang berlaku untuk
                  skema ini.
                </p>
              </div>

              <button
                type="button"
                :disabled="!availableAllowances.length"
                @click="addAllowance"
                class="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus :size="14" />
                Tambah Tunjangan
              </button>
            </div>

            <!-- EMPTY -->
            <div
              v-if="!form.allowances.length"
              class="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-6 text-center"
            >
              <p class="text-sm text-slate-500">
                Belum ada tunjangan.
              </p>

              <p class="mt-1 text-xs text-slate-400">
                Klik "Tambah Tunjangan" untuk menambahkan.
              </p>
            </div>

            <!-- LIST -->
            <div
              v-for="(item, index) in form.allowances"
              :key="index"
              class="mb-3 flex gap-2 last:mb-0"
            >
              <div class="flex-1">
                <BaseSelect
                  v-model="item.allowance_id"
                  :options="
                    getAllowanceOptions(item.allowance_id)
                  "
                  placeholder="Pilih tunjangan"
                />
              </div>

              <div class="w-40">
                <input
                  v-model.number="item.amount"
                  type="number"
                  min="0"
                  class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                  placeholder="Nominal"
                />
              </div>

              <button
                type="button"
                @click="removeAllowance(index)"
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-100 bg-white text-red-500 hover:bg-red-50"
                title="Hapus tunjangan"
              >
                <Trash2 :size="16" />
              </button>
            </div>
          </div>

          <!-- TOTAL -->
          <div
            class="rounded-xl border border-slate-200 bg-white"
          >
            <div
              class="flex items-center justify-between border-b border-slate-100 px-4 py-3"
            >
              <span class="text-sm text-slate-500">
                Total Tunjangan
              </span>

              <span
                class="font-semibold text-slate-700"
              >
                {{ formatRupiah(totalAllowances) }}
              </span>
            </div>

            <div
              class="flex items-center justify-between bg-slate-50 px-4 py-4"
            >
              <span
                class="text-sm font-semibold text-slate-700"
              >
                Total Gaji
              </span>

              <span
                class="text-lg font-bold text-slate-800"
              >
                {{ formatRupiah(totalSalary) }}
              </span>
            </div>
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
          {{ scheme ? "Simpan Perubahan" : "Simpan Skema Gaji" }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>
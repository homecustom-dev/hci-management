<script setup lang="ts">
import { Pencil, Trash2 } from "lucide-vue-next";
import BaseActionButton from "@/components/common/BaseActionButton.vue";

interface Allowance {
  id: number;
  allowance_id: number;
  amount: number | string;
  allowance?: {
    id: number;
    code: string;
    name: string;
    is_active?: boolean;
  };
}

interface Position {
  id: number;
  name: string;
  code?: string;
}

interface SalaryScheme {
  id: number;
  position_id: number;
  employment_status: "training" | "probation" | "active";
  basic_salary: number | string;
  total_allowances?: number | string;
  total_salary?: number | string;
  position?: Position;
  allowances?: Allowance[];
}

const props = defineProps<{
  schemes: SalaryScheme[];
  loading?: boolean;
}>();

const emit = defineEmits<{
  edit: [scheme: SalaryScheme];
  delete: [scheme: SalaryScheme];
}>();

function formatCurrency(value: number | string | undefined) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getStatusLabel(status: SalaryScheme["employment_status"]) {
  const labels = {
    training: "Training",
    probation: "Probation",
    active: "Aktif",
  };

  return labels[status];
}

function getStatusClass(status: SalaryScheme["employment_status"]) {
  const classes = {
    training:
      "bg-amber-50 text-amber-700 border border-amber-200",
    probation:
      "bg-blue-50 text-blue-700 border border-blue-200",
    active:
      "bg-emerald-50 text-emerald-700 border border-emerald-200",
  };

  return classes[status];
}

function getAllowanceTotal(scheme: SalaryScheme) {
  if (
    scheme.total_allowances !== undefined &&
    scheme.total_allowances !== null
  ) {
    return Number(scheme.total_allowances);
  }

  return (scheme.allowances || []).reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );
}

function getTotalSalary(scheme: SalaryScheme) {
  if (
    scheme.total_salary !== undefined &&
    scheme.total_salary !== null
  ) {
    return Number(scheme.total_salary);
  }

  return Number(scheme.basic_salary || 0) + getAllowanceTotal(scheme);
}
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <!-- Loading -->
    <div
      v-if="loading"
      class="flex min-h-[300px] items-center justify-center"
    >
      <div class="flex flex-col items-center gap-3">
        <div
          class="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-slate-700"
        ></div>

        <p class="text-sm text-slate-500">
          Memuat data skema gaji...
        </p>
      </div>
    </div>

    <!-- Empty -->
    <div
      v-else-if="schemes.length === 0"
      class="flex min-h-[300px] flex-col items-center justify-center px-6 text-center"
    >
      <div
        class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-7 w-7 text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="1.7"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M12 6v12m-6-6h12"
          />
        </svg>
      </div>

      <h3 class="text-sm font-semibold text-slate-700">
        Belum ada skema gaji
      </h3>

      <p class="mt-1 max-w-sm text-xs leading-5 text-slate-500">
        Data skema gaji untuk posisi dan status yang dipilih
        belum tersedia.
      </p>
    </div>

    <!-- Table -->
    <div v-else class="overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead>
          <tr class="border-b border-slate-200 bg-slate-50">
            <th
              class="whitespace-nowrap px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Posisi
            </th>

            <th
              class="whitespace-nowrap px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Status
            </th>

            <th
              class="whitespace-nowrap px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Gaji Pokok
            </th>

            <th
              class="whitespace-nowrap px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Tunjangan
            </th>

            <th
              class="whitespace-nowrap px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Total Tunjangan
            </th>

            <th
              class="whitespace-nowrap px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Total Gaji
            </th>

            <th
              class="whitespace-nowrap px-5 py-4 text-center text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Aksi
            </th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100">
          <tr
            v-for="scheme in schemes"
            :key="scheme.id"
            class="transition hover:bg-slate-50/70"
          >
            <!-- Posisi -->
            <td class="px-5 py-4">
              <div>
                <p class="font-semibold text-slate-800">
                  {{ scheme.position?.name || "-" }}
                </p>

                <p
                  v-if="scheme.position?.code"
                  class="mt-1 text-xs text-slate-400"
                >
                  {{ scheme.position.code }}
                </p>
              </div>
            </td>

            <!-- Status -->
            <td class="px-5 py-4">
              <span
                class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                :class="getStatusClass(scheme.employment_status)"
              >
                {{ getStatusLabel(scheme.employment_status) }}
              </span>
            </td>

            <!-- Gaji Pokok -->
            <td class="whitespace-nowrap px-5 py-4 text-right">
              <span class="font-medium text-slate-700">
                {{ formatCurrency(scheme.basic_salary) }}
              </span>
            </td>

            <!-- Tunjangan -->
            <td class="px-5 py-4">
              <div
                v-if="scheme.allowances && scheme.allowances.length > 0"
                class="space-y-1.5"
              >
                <div
                  v-for="item in scheme.allowances"
                  :key="item.id"
                  class="flex min-w-[220px] items-center justify-between gap-4"
                >
                  <span class="text-xs text-slate-500">
                    {{ item.allowance?.name || "Tunjangan" }}
                  </span>

                  <span class="whitespace-nowrap text-xs font-medium text-slate-700">
                    {{ formatCurrency(item.amount) }}
                  </span>
                </div>
              </div>

              <span
                v-else
                class="text-xs italic text-slate-400"
              >
                Tidak ada tunjangan
              </span>
            </td>

            <!-- Total Tunjangan -->
            <td class="whitespace-nowrap px-5 py-4 text-right">
              <span class="font-medium text-slate-700">
                {{ formatCurrency(getAllowanceTotal(scheme)) }}
              </span>
            </td>

            <!-- Total Gaji -->
            <td class="whitespace-nowrap px-5 py-4 text-right">
              <span class="font-bold text-slate-800">
                {{ formatCurrency(getTotalSalary(scheme)) }}
              </span>
            </td>

            <!-- Aksi -->
            <td class="px-5 py-4">
              <div class="flex items-center justify-center gap-2">
                <BaseActionButton
                  variant="primary"
                  title="Edit skema gaji"
                  @click="emit('edit', scheme)"
                >
                  <Pencil :size="16" />
                </BaseActionButton>

                <BaseActionButton
                  variant="danger"
                  title="Hapus skema gaji"
                  @click="emit('delete', scheme)"
                >
                  <Trash2 :size="16" />
                </BaseActionButton>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Footer -->
    <div
      v-if="!loading && schemes.length > 0"
      class="border-t border-slate-100 bg-slate-50/50 px-5 py-3"
    >
      <p class="text-xs text-slate-500">
        Menampilkan
        <span class="font-semibold text-slate-700">
          {{ schemes.length }}
        </span>
        skema gaji
      </p>
    </div>
  </div>
</template>
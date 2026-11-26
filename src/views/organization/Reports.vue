<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import {
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  Users,
  Wallet,
  XCircle,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type Area = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
};

type BranchReport = {
  id: number;
  code: string;
  name: string;
  area_id: number;
  area_name: string;
  target: number;
  omzet: number;
  employees_count: number;
  attendance_present: number;
  attendance_total: number;
};

type Summary = {
  total_area: number;
  total_branch: number;
  total_employee: number;
  total_omzet: number;
  total_target: number;
  attendance_percentage: number;
};

const loading = ref(false);
const loadingAreas = ref(false);

const error = ref("");
const success = ref("");

const areas = ref<Area[]>([]);
const reports = ref<BranchReport[]>([]);

const selectedArea = ref<string | number>("");
const period = ref("");

const summary = ref<Summary>({
  total_area: 0,
  total_branch: 0,
  total_employee: 0,
  total_omzet: 0,
  total_target: 0,
  attendance_percentage: 0,
});

const areaOptions = ref<
  {
    value: number;
    label: string;
  }[]
>([]);

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(
    value || 0
  );
}

function formatPercentage(value: number) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function targetPercentage(
  omzet: number,
  target: number
) {
  if (!target) {
    return 0;
  }

  return (omzet / target) * 100;
}

function targetStatus(
  omzet: number,
  target: number
) {
  if (!target) {
    return "Belum Ada Target";
  }

  return omzet >= target
    ? "Tercapai"
    : "Belum Tercapai";
}

function targetStatusClass(
  omzet: number,
  target: number
) {
  if (!target) {
    return "bg-slate-100 text-slate-500";
  }

  return omzet >= target
    ? "bg-slate-100 text-slate-700"
    : "bg-slate-50 text-slate-500";
}

async function loadAreas() {
  loadingAreas.value = true;

  try {
    const response = await api.get(
      "/organization/areas",
      {
        params: {
          per_page: 1000,
        },
      }
    );

    const result = response.data.data;

    areas.value = result.data ?? [];

    areaOptions.value = areas.value
      .filter(
        (area) => area.is_active
      )
      .map((area) => ({
        value: area.id,
        label: `${area.code} - ${area.name}`,
      }));
  } catch (err: any) {
    console.error(
      "Gagal mengambil area:",
      err
    );

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data area.";
  } finally {
    loadingAreas.value = false;
  }
}

async function loadReport() {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get(
      "/reports/areas",
      {
        params: {
          area_id:
            selectedArea.value ||
            undefined,

          period:
            period.value ||
            undefined,
        },
      }
    );

    const data = response.data.data;

    summary.value = {
      total_area:
        data.summary?.total_area ?? 0,

      total_branch:
        data.summary?.total_branch ?? 0,

      total_employee:
        data.summary?.total_employee ?? 0,

      total_omzet:
        data.summary?.total_omzet ?? 0,

      total_target:
        data.summary?.total_target ?? 0,

      attendance_percentage:
        data.summary
          ?.attendance_percentage ?? 0,
    };

    reports.value =
      data.branches ?? [];
  } catch (err: any) {
    console.error(
      "Gagal mengambil laporan area:",
      err
    );

    reports.value = [];

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil laporan area.";
  } finally {
    loading.value = false;
  }
}

function resetFilter() {
  selectedArea.value = "";
  period.value = "";

  loadReport();
}

watch(
  [selectedArea, period],
  () => {
    loadReport();
  }
);

onMounted(async () => {
  const now = new Date();

  period.value = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;

  await loadAreas();
  await loadReport();
});

const averageTarget = computed(() => {
  if (!summary.value.total_target) {
    return 0;
  }

  return (
    (summary.value.total_omzet /
      summary.value.total_target) *
    100
  );
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >

      <div>

        <div
          class="flex items-center gap-2"
        >

          <BarChart3
            :size="24"
            class="text-slate-600"
          />

          <h1
            class="text-2xl font-bold text-slate-800"
          >
            Laporan Area
          </h1>

        </div>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          Monitoring performa area dan seluruh cabang di dalamnya.
        </p>

      </div>

      <button
        type="button"
        @click="loadReport"
        :disabled="loading"
        class="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
      >

        <RefreshCw
          :size="16"
          :class="
            loading
              ? 'animate-spin'
              : ''
          "
        />

        Refresh

      </button>

    </div>

    <!-- ERROR -->
    <div
      v-if="error"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >

      {{ error }}

      <button
        type="button"
        @click="error = ''"
        class="ml-2 underline"
      >
        Tutup
      </button>

    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4"
    >

      <div
        class="grid grid-cols-1 gap-4 md:grid-cols-3"
      >

        <!-- AREA -->
        <div>

          <label
            class="mb-2 block text-xs font-semibold uppercase text-slate-500"
          >
            Area
          </label>

          <BaseSelect
            v-model="selectedArea"
            :options="[
              {
                value: '',
                label: 'Semua Area'
              },
              ...areaOptions
            ]"
            placeholder="Pilih Area"
          />

        </div>

        <!-- PERIODE -->
        <div>

          <label
            class="mb-2 block text-xs font-semibold uppercase text-slate-500"
          >
            Periode
          </label>

          <div
            class="relative"
          >

            <CalendarDays
              :size="16"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="period"
              type="month"
              class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
            />

          </div>

        </div>

        <!-- RESET -->
        <div
          class="flex items-end"
        >

          <button
            type="button"
            @click="resetFilter"
            class="h-10 w-full rounded-lg border border-slate-200 px-4 text-sm text-slate-600 hover:bg-slate-50"
          >
            Reset Filter
          </button>

        </div>

      </div>

    </div>

    <!-- SUMMARY -->
    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
    >

      <!-- OMZET -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-start justify-between"
        >

          <div>

            <p
              class="text-xs font-medium text-slate-500"
            >
              Total Omzet
            </p>

            <p
              class="mt-2 text-xl font-bold text-slate-800"
            >
              {{ formatRupiah(
                summary.total_omzet
              ) }}
            </p>

          </div>

          <div
            class="rounded-lg bg-slate-100 p-2.5"
          >
            <Wallet
              :size="19"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

      <!-- TARGET -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-start justify-between"
        >

          <div>

            <p
              class="text-xs font-medium text-slate-500"
            >
              Target Omzet
            </p>

            <p
              class="mt-2 text-xl font-bold text-slate-800"
            >
              {{ formatRupiah(
                summary.total_target
              ) }}
            </p>

          </div>

          <div
            class="rounded-lg bg-slate-100 p-2.5"
          >
            <BarChart3
              :size="19"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

      <!-- CABANG -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-start justify-between"
        >

          <div>

            <p
              class="text-xs font-medium text-slate-500"
            >
              Total Cabang
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{
                formatNumber(
                  summary.total_branch
                )
              }}
            </p>

          </div>

          <div
            class="rounded-lg bg-slate-100 p-2.5"
          >
            <Building2
              :size="19"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

      <!-- KARYAWAN -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-start justify-between"
        >

          <div>

            <p
              class="text-xs font-medium text-slate-500"
            >
              Total Karyawan
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{
                formatNumber(
                  summary.total_employee
                )
              }}
            </p>

          </div>

          <div
            class="rounded-lg bg-slate-100 p-2.5"
          >
            <Users
              :size="19"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

      <!-- KEHADIRAN -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-start justify-between"
        >

          <div>

            <p
              class="text-xs font-medium text-slate-500"
            >
              Kehadiran
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{
                formatPercentage(
                  summary.attendance_percentage
                )
              }}
            </p>

          </div>

          <div
            class="rounded-lg bg-slate-100 p-2.5"
          >
            <CheckCircle2
              :size="19"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

    </div>

    <!-- TARGET PROGRESS -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-5"
    >

      <div
        class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >

        <div>

          <p
            class="text-sm font-semibold text-slate-800"
          >
            Pencapaian Target Area
          </p>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Perbandingan omzet aktual terhadap target periode.
          </p>

        </div>

        <span
          class="text-lg font-bold text-slate-800"
        >
          {{
            formatPercentage(
              averageTarget
            )
          }}
        </span>

      </div>

      <div
        class="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"
      >

        <div
          class="h-full rounded-full bg-slate-700 transition-all"
          :style="{
            width:
              Math.min(
                averageTarget,
                100
              ) + '%'
          }"
        ></div>

      </div>

    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >

      <div
        class="border-b border-slate-100 px-5 py-4"
      >

        <div>

          <h2
            class="text-sm font-bold text-slate-800"
          >
            Rekap Cabang
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Performa setiap cabang berdasarkan area.
          </p>

        </div>

      </div>

      <div
        class="overflow-x-auto"
      >

        <table
          class="w-full min-w-[1050px] text-left text-sm"
        >

          <thead
            class="bg-slate-50 text-xs uppercase text-slate-500"
          >

            <tr>

              <th class="px-5 py-4">
                No.
              </th>

              <th class="px-5 py-4">
                Cabang
              </th>

              <th class="px-5 py-4">
                Area
              </th>

              <th class="px-5 py-4 text-right">
                Target
              </th>

              <th class="px-5 py-4 text-right">
                Omzet
              </th>

              <th class="px-5 py-4">
                Pencapaian
              </th>

              <th class="px-5 py-4 text-center">
                Karyawan
              </th>

              <th class="px-5 py-4 text-center">
                Kehadiran
              </th>

              <th class="px-5 py-4">
                Status
              </th>

            </tr>

          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >

            <!-- LOADING -->
            <tr v-if="loading">

              <td
                colspan="9"
                class="px-5 py-12 text-center text-slate-500"
              >

                <RefreshCw
                  :size="22"
                  class="mx-auto mb-2 animate-spin"
                />

                Memuat laporan area...

              </td>

            </tr>

            <!-- EMPTY -->
            <tr
              v-else-if="
                reports.length === 0
              "
            >

              <td
                colspan="9"
                class="px-5 py-12 text-center text-slate-400"
              >

                Tidak ada data laporan untuk periode ini.

              </td>

            </tr>

            <!-- DATA -->
            <tr
              v-for="(
                branch,
                index
              ) in reports"
              v-else
              :key="branch.id"
              class="hover:bg-slate-50"
            >

              <td
                class="px-5 py-4 text-slate-500"
              >
                {{ index + 1 }}
              </td>

              <td
                class="px-5 py-4"
              >

                <p
                  class="font-semibold text-slate-800"
                >
                  {{ branch.name }}
                </p>

                <p
                  class="mt-1 text-xs text-slate-400"
                >
                  {{ branch.code }}
                </p>

              </td>

              <td
                class="px-5 py-4"
              >

                <p
                  class="font-medium text-slate-700"
                >
                  {{ branch.area_name }}
                </p>

              </td>

              <td
                class="px-5 py-4 text-right text-slate-600"
              >
                {{ formatRupiah(
                  branch.target
                ) }}
              </td>

              <td
                class="px-5 py-4 text-right font-semibold text-slate-800"
              >
                {{ formatRupiah(
                  branch.omzet
                ) }}
              </td>

              <td class="px-5 py-4">

                <div
                  class="min-w-[120px]"
                >

                  <div
                    class="flex items-center justify-between text-xs"
                  >

                    <span
                      class="text-slate-500"
                    >
                      {{
                        formatPercentage(
                          targetPercentage(
                            branch.omzet,
                            branch.target
                          )
                        )
                      }}
                    </span>

                  </div>

                  <div
                    class="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"
                  >

                    <div
                      class="h-full rounded-full bg-slate-700"
                      :style="{
                        width:
                          Math.min(
                            targetPercentage(
                              branch.omzet,
                              branch.target
                            ),
                            100
                          ) +
                          '%'
                      }"
                    ></div>

                  </div>

                </div>

              </td>

              <td
                class="px-5 py-4 text-center text-slate-600"
              >
                {{
                  formatNumber(
                    branch.employees_count
                  )
                }}
              </td>

              <td
                class="px-5 py-4 text-center"
              >

                <span
                  class="font-medium text-slate-700"
                >
                  {{
                    branch.attendance_total
                      ? formatPercentage(
                          (branch.attendance_present /
                            branch.attendance_total) *
                            100
                        )
                      : "0%"
                  }}
                </span>

              </td>

              <td
                class="px-5 py-4"
              >

                <span
                  class="inline-flex rounded-full px-3 py-1 text-xs font-medium"
                  :class="
                    targetStatusClass(
                      branch.omzet,
                      branch.target
                    )
                  "
                >
                  {{
                    targetStatus(
                      branch.omzet,
                      branch.target
                    )
                  }}
                </span>

              </td>

            </tr>

          </tbody>

        </table>

      </div>

    </div>

  </div>
</template>
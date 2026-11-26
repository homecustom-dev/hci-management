<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
} from "vue";

import {
  ArrowLeft,
  CalendarDays,
  Check,
  Users,
} from "lucide-vue-next";

import { useRouter } from "vue-router";

import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";

interface Employee {
  id: number;
  employee_number?: string;
  name: string;

  position?: {
    name: string;
  };

  area?: {
    name: string;
  };

  branch?: {
    name: string;
  };
}

interface Shift {
  id: number;
  code: string;
  name: string;
  start_time: string;
  end_time: string;
  is_active?: boolean;
}

type DayKey =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

interface DaySchedule {
  shift_id: string;
  status: string;
  notes: string;
}

const router = useRouter();

/* =========================================================
 * DATA
 * ========================================================= */

const employees = ref<Employee[]>([]);
const shifts = ref<Shift[]>([]);

const loading = ref(true);
const saving = ref(false);
const errorMessage = ref("");

/* =========================================================
 * FORM
 * ========================================================= */

const form = ref({
  employee_ids: [] as number[],

  start_date:
    new Date()
      .toISOString()
      .slice(0, 10),

  end_date:
    new Date()
      .toISOString()
      .slice(0, 10),

  weekly_schedule: {
    monday: {
      shift_id: "",
      status: "scheduled",
      notes: "",
    },

    tuesday: {
      shift_id: "",
      status: "scheduled",
      notes: "",
    },

    wednesday: {
      shift_id: "",
      status: "scheduled",
      notes: "",
    },

    thursday: {
      shift_id: "",
      status: "scheduled",
      notes: "",
    },

    friday: {
      shift_id: "",
      status: "scheduled",
      notes: "",
    },

    saturday: {
      shift_id: "",
      status: "scheduled",
      notes: "",
    },

    sunday: {
      shift_id: "",
      status: "off",
      notes: "",
    },
  } as Record<DayKey, DaySchedule>,
});

/* =========================================================
 * OPTIONS
 * ========================================================= */

const days = [
  {
    key: "monday" as DayKey,
    label: "Senin",
  },

  {
    key: "tuesday" as DayKey,
    label: "Selasa",
  },

  {
    key: "wednesday" as DayKey,
    label: "Rabu",
  },

  {
    key: "thursday" as DayKey,
    label: "Kamis",
  },

  {
    key: "friday" as DayKey,
    label: "Jumat",
  },

  {
    key: "saturday" as DayKey,
    label: "Sabtu",
  },

  {
    key: "sunday" as DayKey,
    label: "Minggu",
  },
];

const statusOptions = [
  {
    value: "scheduled",
    label: "Terjadwal",
  },

  {
    value: "off",
    label: "Libur",
  },

  {
    value: "leave",
    label: "Cuti",
  },

  {
    value: "permission",
    label: "Izin",
  },

  {
    value: "sick",
    label: "Sakit",
  },

  {
    value: "holiday",
    label: "Hari Libur",
  },
];

const shiftOptions = computed(() => [
  {
    value: "",
    label: "Pilih Shift",
  },

  ...shifts.value
    .filter(
      (item) => item.is_active !== false
    )
    .map((item) => ({
      value: String(item.id),
      label:
        `${item.code} - ${item.name}` +
        ` (${item.start_time} - ${item.end_time})`,
    })),
]);

/* =========================================================
 * COMPUTED
 * ========================================================= */

const selectedEmployeeCount = computed(
  () =>
    form.value.employee_ids.length
);

const allEmployeesSelected = computed(() => {
  return (
    employees.value.length > 0 &&
    form.value.employee_ids.length ===
      employees.value.length
  );
});

/* =========================================================
 * LOAD DATA
 * ========================================================= */

function extractList(response: any): any[] {
  const data = response?.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
}

async function loadEmployees() {
  const response = await api.get(
    "/employees",
    {
      params: {
        per_page: 1000,
        employment_status: "active",
      },
    }
  );

  const result = response.data?.data;

  employees.value = Array.isArray(result)
    ? result
    : result?.data ?? [];
}

async function loadShifts() {
  const response = await api.get(
    "/hr/shifts",
    {
      params: {
        per_page: 1000,
        status: "active",
      },
    }
  );

  shifts.value = extractList(response);
}

async function loadData() {
  loading.value = true;
  errorMessage.value = "";

  try {
    await Promise.all([
      loadEmployees(),
      loadShifts(),
    ]);
  } catch (error: any) {
    console.error(error);

    if (error.response?.status === 403) {
      errorMessage.value =
        "Anda tidak memiliki izin mengambil data untuk jadwal massal.";
    } else {
      errorMessage.value =
        error.response?.data?.message ??
        "Gagal memuat data jadwal massal.";
    }
  } finally {
    loading.value = false;
  }
}

/* =========================================================
 * EMPLOYEE SELECTION
 * ========================================================= */

function toggleEmployee(
  employeeId: number
) {
  const index =
    form.value.employee_ids.indexOf(
      employeeId
    );

  if (index >= 0) {
    form.value.employee_ids.splice(
      index,
      1
    );
  } else {
    form.value.employee_ids.push(
      employeeId
    );
  }
}

function toggleAllEmployees() {
  if (allEmployeesSelected.value) {
    form.value.employee_ids = [];
    return;
  }

  form.value.employee_ids =
    employees.value.map(
      (employee) => employee.id
    );
}

/* =========================================================
 * DAY
 * ========================================================= */

function updateDayStatus(
  day: DayKey,
  status: string
) {
  form.value.weekly_schedule[
    day
  ].status = status;

  if (status !== "scheduled") {
    form.value.weekly_schedule[
      day
    ].shift_id = "";
  }
}

/* =========================================================
 * VALIDATION
 * ========================================================= */

function validateForm() {
  errorMessage.value = "";

  if (
    form.value.employee_ids.length === 0
  ) {
    errorMessage.value =
      "Pilih minimal satu karyawan.";

    return false;
  }

  if (!form.value.start_date) {
    errorMessage.value =
      "Tanggal mulai wajib diisi.";

    return false;
  }

  if (!form.value.end_date) {
    errorMessage.value =
      "Tanggal selesai wajib diisi.";

    return false;
  }

  if (
    form.value.end_date <
    form.value.start_date
  ) {
    errorMessage.value =
      "Tanggal selesai tidak boleh sebelum tanggal mulai.";

    return false;
  }

  for (const day of days) {
    const config =
      form.value.weekly_schedule[
        day.key
      ];

    if (
      config.status === "scheduled" &&
      !config.shift_id
    ) {
      errorMessage.value =
        `Shift ${day.label} belum dipilih.`;

      return false;
    }
  }

  return true;
}

/* =========================================================
 * SAVE
 * ========================================================= */

async function saveBulkSchedule() {
  if (!validateForm()) {
    return;
  }

  saving.value = true;
  errorMessage.value = "";

  try {
    const payload = {
      employee_ids:
        form.value.employee_ids,

      start_date:
        form.value.start_date,

      end_date:
        form.value.end_date,

      weekly_schedule:
        form.value.weekly_schedule,
    };

    const response = await api.post(
      "/hr/schedules/bulk-weekly",
      payload
    );

    const created =
      response.data?.created ?? 0;

    const skipped =
      response.data?.skipped ?? 0;

    alert(
      `Jadwal massal berhasil dibuat.\n\n` +
      `Jadwal dibuat: ${created}\n` +
      `Jadwal dilewati: ${skipped}`
    );

    router.push("/hr/schedules");
  } catch (error: any) {
    console.error(error);

    if (
      error.response?.status === 422
    ) {
      const errors =
        error.response?.data?.errors;

      if (errors) {
        const firstError =
          Object.values(errors)[0];

        if (
          Array.isArray(firstError)
        ) {
          errorMessage.value =
            String(firstError[0]);
        } else {
          errorMessage.value =
            String(firstError);
        }
      } else {
        errorMessage.value =
          error.response?.data
            ?.message ??
          "Data jadwal massal tidak valid.";
      }
    } else if (
      error.response?.status === 403
    ) {
      errorMessage.value =
        "Anda tidak memiliki izin membuat jadwal massal.";
    } else {
      errorMessage.value =
        error.response?.data?.message ??
        "Gagal membuat jadwal massal.";
    }
  } finally {
    saving.value = false;
  }
}

/* =========================================================
 * BACK
 * ========================================================= */

function goBack() {
  if (!saving.value) {
    router.push("/hr/schedules");
  }
}

/* =========================================================
 * INITIAL
 * ========================================================= */

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <button
          type="button"
          @click="goBack"
          class="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-800"
        >
          <ArrowLeft :size="16" />
          Kembali ke Jadwal Kerja
        </button>

        <div class="flex items-center gap-2">
          <CalendarDays
            :size="24"
            class="text-slate-600"
          />

          <h1
            class="text-2xl font-bold text-slate-800"
          >
            Jadwal Kerja Massal
          </h1>
        </div>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          Buat jadwal untuk banyak karyawan
          berdasarkan pola mingguan.
        </p>
      </div>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- LOADING -->
    <div
      v-if="loading"
      class="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center"
    >
      <div
        class="inline-flex items-center gap-2 text-sm text-slate-500"
      >
        <span
          class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
        />

        Memuat data jadwal massal...
      </div>
    </div>

    <!-- FORM -->
    <div
      v-else
      class="space-y-6"
    >

      <!-- KARYAWAN -->
      <section
        class="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div
          class="border-b border-slate-200 px-6 py-5"
        >
          <div
            class="flex items-center gap-3"
          >
            <div
              class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
            >
              <Users :size="19" />
            </div>

            <div>
              <h2
                class="text-base font-bold text-slate-800"
              >
                Pilih Karyawan
              </h2>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                Pilih satu atau beberapa karyawan
                yang akan diberikan jadwal.
              </p>
            </div>
          </div>
        </div>

        <div class="p-6">

          <!-- SELECT ALL -->
          <label
            class="mb-4 flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
          >
            <input
              type="checkbox"
              :checked="
                allEmployeesSelected
              "
              @change="
                toggleAllEmployees
              "
              class="h-4 w-4 rounded border-slate-300"
            />

            <div>
              <p
                class="text-sm font-semibold text-slate-700"
              >
                Pilih Semua Karyawan Aktif
              </p>

              <p
                class="mt-0.5 text-xs text-slate-400"
              >
                {{ selectedEmployeeCount }}
                karyawan dipilih
              </p>
            </div>
          </label>

          <!-- EMPLOYEE LIST -->
          <div
            class="max-h-80 overflow-y-auto rounded-lg border border-slate-200"
          >
            <label
              v-for="employee in employees"
              :key="employee.id"
              class="flex cursor-pointer items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-b-0 hover:bg-slate-50"
            >
              <input
                type="checkbox"
                :checked="
                  form.employee_ids.includes(
                    employee.id
                  )
                "
                @change="
                  toggleEmployee(
                    employee.id
                  )
                "
                class="h-4 w-4 rounded border-slate-300"
              />

              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600"
              >
                {{
                  employee.name
                    ?.charAt(0)
                    ?.toUpperCase()
                }}
              </div>

              <div class="min-w-0 flex-1">
                <p
                  class="text-sm font-semibold text-slate-800"
                >
                  {{ employee.name }}
                </p>

                <p
                  class="mt-0.5 text-xs text-slate-400"
                >
                  {{
                    employee.employee_number ??
                    "-"
                  }}

                  <span
                    v-if="
                      employee.position?.name
                    "
                  >
                    ·
                    {{
                      employee.position.name
                    }}
                  </span>

                  <span
                    v-if="
                      employee.branch?.name
                    "
                  >
                    ·
                    {{
                      employee.branch.name
                    }}
                  </span>
                </p>
              </div>

              <Check
                v-if="
                  form.employee_ids.includes(
                    employee.id
                  )
                "
                :size="17"
                class="text-emerald-600"
              />
            </label>

            <div
              v-if="!employees.length"
              class="px-4 py-8 text-center text-sm text-slate-400"
            >
              Tidak ada karyawan aktif.
            </div>
          </div>
        </div>
      </section>

      <!-- PERIODE -->
      <section
        class="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div
          class="border-b border-slate-200 px-6 py-5"
        >
          <div>
            <h2
              class="text-base font-bold text-slate-800"
            >
              Periode Jadwal
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Tentukan periode yang akan
              dibuatkan jadwal.
            </p>
          </div>
        </div>

        <div
          class="grid grid-cols-1 gap-4 p-6 md:grid-cols-2"
        >
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Tanggal Mulai
              <span class="text-red-500">
                *
              </span>
            </label>

            <input
              v-model="
                form.start_date
              "
              type="date"
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-1 focus:ring-slate-300"
            />
          </div>

          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Tanggal Selesai
              <span class="text-red-500">
                *
              </span>
            </label>

            <input
              v-model="
                form.end_date
              "
              type="date"
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-1 focus:ring-slate-300"
            />
          </div>
        </div>
      </section>

      <!-- WEEKLY PATTERN -->
      <section
        class="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div
          class="border-b border-slate-200 px-6 py-5"
        >
          <div>
            <h2
              class="text-base font-bold text-slate-800"
            >
              Pola Jadwal Mingguan
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Pola ini akan diulang selama
              periode yang dipilih.
            </p>
          </div>
        </div>

        <div class="p-6">

          <div
            class="overflow-x-auto rounded-lg border border-slate-200"
          >
            <table
              class="min-w-[900px] w-full"
            >
              <thead
                class="border-b border-slate-200 bg-slate-50"
              >
                <tr>
                  <th
                    class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Hari
                  </th>

                  <th
                    class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Status
                  </th>

                  <th
                    class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Shift
                  </th>

                  <th
                    class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Catatan
                  </th>
                </tr>
              </thead>

              <tbody
                class="divide-y divide-slate-100"
              >
                <tr
                  v-for="day in days"
                  :key="day.key"
                  class="hover:bg-slate-50"
                >
                  <!-- DAY -->
                  <td
                    class="px-4 py-4"
                  >
                    <span
                      class="font-semibold text-slate-700"
                    >
                      {{ day.label }}
                    </span>

                    <span
                      v-if="
                        day.key ===
                        'sunday'
                      "
                      class="ml-2 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500"
                    >
                      Default Libur
                    </span>
                  </td>

                  <!-- STATUS -->
                  <td
                    class="w-48 px-4 py-4"
                  >
                    <BaseSelect
                      :model-value="
                        form
                          .weekly_schedule[
                          day.key
                        ].status
                      "
                      :options="
                        statusOptions
                      "
                      placeholder="Pilih status"
                      @update:model-value="
                        (value) =>
                          updateDayStatus(
                            day.key,
                            String(
                              value
                            )
                          )
                      "
                    />
                  </td>

                  <!-- SHIFT -->
                  <td
                    class="w-80 px-4 py-4"
                  >
                    <BaseSelect
                      v-model="
                        form
                          .weekly_schedule[
                          day.key
                        ].shift_id
                      "
                      :options="
                        shiftOptions
                      "
                      placeholder="Pilih shift"
                      :disabled="
                        form
                          .weekly_schedule[
                          day.key
                        ].status !==
                        'scheduled'
                      "
                    />
                  </td>

                  <!-- NOTES -->
                  <td
                    class="px-4 py-4"
                  >
                    <input
                      v-model="
                        form
                          .weekly_schedule[
                          day.key
                        ].notes
                      "
                      type="text"
                      placeholder="Opsional"
                      class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-1 focus:ring-slate-300"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- INFO -->
          <div
            class="mt-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3"
          >
            <div
              class="flex gap-3"
            >
              <CalendarDays
                :size="17"
                class="mt-0.5 shrink-0 text-blue-600"
              />

              <div>
                <p
                  class="text-xs font-semibold text-blue-700"
                >
                  Cara kerja jadwal massal
                </p>

                <p
                  class="mt-1 text-xs leading-5 text-blue-600"
                >
                  Sistem akan mengulang pola
                  Senin sampai Minggu selama
                  periode yang dipilih.
                  Jadwal yang sudah ada tidak
                  akan ditimpa.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SUMMARY -->
      <section
        class="rounded-xl border border-slate-200 bg-slate-50 p-5"
      >
        <div
          class="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <div>
            <p
              class="text-xs text-slate-400"
            >
              Karyawan
            </p>

            <p
              class="mt-1 text-lg font-bold text-slate-800"
            >
              {{ selectedEmployeeCount }}
            </p>
          </div>

          <div>
            <p
              class="text-xs text-slate-400"
            >
              Periode
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              {{
                form.start_date ||
                "-"
              }}
              -
              {{
                form.end_date ||
                "-"
              }}
            </p>
          </div>

          <div>
            <p
              class="text-xs text-slate-400"
            >
              Pola
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              Mingguan
            </p>
          </div>
        </div>
      </section>

      <!-- FOOTER -->
      <div
        class="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end"
      >
        <BaseButton
          variant="outline"
          :disabled="saving"
          @click="goBack"
        >
          Batal
        </BaseButton>

        <BaseButton
          variant="primary"
          :loading="saving"
          :disabled="
            !selectedEmployeeCount
          "
          @click="saveBulkSchedule"
        >
          <CalendarDays :size="16" />
          Generate Jadwal
        </BaseButton>
      </div>
    </div>
  </div>
</template>
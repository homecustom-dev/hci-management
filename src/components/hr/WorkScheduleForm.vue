<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
} from "vue";

import {
  ArrowLeft,
  CalendarDays,
} from "lucide-vue-next";

import {
  useRoute,
  useRouter,
} from "vue-router";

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

interface Schedule {
  id?: number;
  employee_id: number | null;
  shift_id: number | null;
  schedule_date: string;
  status: string;
  notes: string | null;
}

const router = useRouter();
const route = useRoute();

const employees = ref<Employee[]>([]);
const shifts = ref<Shift[]>([]);

const loading = ref(false);
const saving = ref(false);
const error = ref("");

const isEdit = computed(() => {
  return !!route.params.id;
});

const form = ref<Schedule>({
  employee_id: null,
  shift_id: null,
  schedule_date:
    new Date().toISOString().slice(0, 10),
  status: "scheduled",
  notes: null,
});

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

const employeeOptions = computed(() =>
  employees.value.map((item) => ({
    value: item.id,
    label: item.employee_number
      ? `${item.employee_number} - ${item.name}`
      : item.name,
  }))
);

const shiftOptions = computed(() =>
  shifts.value
    .filter(
      (item) => item.is_active !== false
    )
    .map((item) => ({
      value: item.id,
      label:
        `${item.code} - ${item.name} ` +
        `(${item.start_time} - ${item.end_time})`,
    }))
);

const selectedEmployee = computed(() => {
  return employees.value.find(
    (item) =>
      Number(item.id) ===
      Number(form.value.employee_id)
  );
});

const selectedShift = computed(() => {
  return shifts.value.find(
    (item) =>
      Number(item.id) ===
      Number(form.value.shift_id)
  );
});

const shiftRequired = computed(() => {
  return form.value.status === "scheduled";
});

async function loadEmployees() {
  const response = await api.get("/employees", {
    params: {
      per_page: 1000,
      employment_status: "active",
    },
  });

  const result = response.data?.data;

  employees.value =
    result?.data ??
    (Array.isArray(result) ? result : []);
}

async function loadShifts() {
  const response = await api.get("/hr/shifts", {
    params: {
      per_page: 100,
      status: "active",
    },
  });

  shifts.value = response.data?.data ?? [];
}

async function loadSchedule() {
  if (!route.params.id) {
    return;
  }

  const response = await api.get(
    `/hr/schedules/${route.params.id}`
  );

  const data = response.data?.data;

  if (!data) {
    return;
  }

  form.value = {
    employee_id:
      data.employee_id ?? null,

    shift_id:
      data.shift_id ?? null,

    schedule_date:
      data.schedule_date ?? "",

    status:
      data.status ?? "scheduled",

    notes:
      data.notes ?? null,
  };
}

function handleStatusChange() {
  if (form.value.status !== "scheduled") {
    form.value.shift_id = null;
  }
}

function goBack() {
  router.push("/hr/schedules");
}

async function submitForm() {
  error.value = "";

  if (!form.value.employee_id) {
    error.value = "Karyawan wajib dipilih.";
    return;
  }

  if (!form.value.schedule_date) {
    error.value = "Tanggal jadwal wajib diisi.";
    return;
  }

  if (
    form.value.status === "scheduled" &&
    !form.value.shift_id
  ) {
    error.value =
      "Shift wajib dipilih untuk jadwal terjadwal.";
    return;
  }

  saving.value = true;

  const payload = {
    employee_id:
      Number(form.value.employee_id),

    shift_id:
      form.value.shift_id
        ? Number(form.value.shift_id)
        : null,

    schedule_date:
      form.value.schedule_date,

    status:
      form.value.status,

    notes:
      form.value.notes?.trim() || null,
  };

  try {
    if (isEdit.value) {
      await api.put(
        `/hr/schedules/${route.params.id}`,
        payload
      );
    } else {
      await api.post(
        "/hr/schedules",
        payload
      );
    }

    router.push("/hr/schedules");
  } catch (err: any) {
    console.error(err);

    if (err?.response?.status === 422) {
      const errors =
        err.response.data?.errors;

      if (errors) {
        error.value =
          Object.values(errors)
            .flat()
            .join(" ");
      } else {
        error.value =
          err.response.data?.message ??
          "Data jadwal tidak valid.";
      }
    } else {
      error.value =
        err?.response?.data?.message ??
        "Gagal menyimpan jadwal kerja.";
    }
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  loading.value = true;
  error.value = "";

  try {
    await Promise.all([
      loadEmployees(),
      loadShifts(),
    ]);

    await loadSchedule();
  } catch (err: any) {
    console.error(err);

    error.value =
      err?.response?.data?.message ??
      "Gagal memuat data jadwal kerja.";
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div>
        <div class="flex items-center gap-2">
          <CalendarDays
            :size="24"
            class="text-slate-600"
          />

          <h1
            class="text-2xl font-bold text-slate-800"
          >
            {{
              isEdit
                ? "Edit Jadwal Kerja"
                : "Tambah Jadwal Kerja"
            }}
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          {{
            isEdit
              ? "Perbarui jadwal kerja karyawan."
              : "Tambahkan jadwal kerja karyawan."
          }}
        </p>
      </div>

      <BaseButton
        type="button"
        variant="outline"
        @click="goBack"
      >
        <ArrowLeft :size="16" />
        Kembali
      </BaseButton>
    </div>

    <!-- ERROR -->
    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <!-- LOADING -->
    <div
      v-if="loading"
      class="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500"
    >
      Memuat data jadwal kerja...
    </div>

    <!-- FORM -->
    <div
      v-else
      class="rounded-xl border border-slate-200 bg-white"
    >
      <form
        @submit.prevent="submitForm"
      >
        <div class="space-y-6 p-6">

          <!-- KARYAWAN -->
          <div>
            <BaseSelect
              v-model="form.employee_id"
              label="Karyawan"
              placeholder="Pilih karyawan"
              :options="employeeOptions"
              required
            />

            <div
              v-if="selectedEmployee"
              class="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
            >
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <p class="text-[11px] uppercase tracking-wide text-slate-400">
                    Jabatan
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{
                      selectedEmployee.position?.name ??
                      "-"
                    }}
                  </p>
                </div>

                <div>
                  <p class="text-[11px] uppercase tracking-wide text-slate-400">
                    Area
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{
                      selectedEmployee.area?.name ??
                      "-"
                    }}
                  </p>
                </div>

                <div>
                  <p class="text-[11px] uppercase tracking-wide text-slate-400">
                    Cabang
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{
                      selectedEmployee.branch?.name ??
                      "-"
                    }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- TANGGAL + STATUS -->
          <div
            class="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <div>
              <label
                class="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Tanggal Jadwal
                <span class="text-red-500">*</span>
              </label>

              <input
                v-model="form.schedule_date"
                type="date"
                required
                class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
              />
            </div>

            <BaseSelect
              v-model="form.status"
              label="Status"
              :options="statusOptions"
              required
              @update:model-value="handleStatusChange"
            />
          </div>

          <!-- SHIFT -->
          <div>
            <BaseSelect
              v-model="form.shift_id"
              label="Shift Kerja"
              placeholder="Pilih shift kerja"
              :options="shiftOptions"
              :required="shiftRequired"
              :disabled="form.status !== 'scheduled'"
            />

            <p
              v-if="form.status !== 'scheduled'"
              class="mt-1.5 text-xs text-slate-400"
            >
              Shift tidak diperlukan untuk status
              {{ statusOptions.find(
                item => item.value === form.status
              )?.label?.toLowerCase() }}.
            </p>
          </div>

          <!-- DETAIL SHIFT -->
          <div
            v-if="selectedShift && form.status === 'scheduled'"
            class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3"
          >
            <p class="text-xs font-semibold text-emerald-700">
              Detail Shift
            </p>

            <div
              class="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm text-emerald-800"
            >
              <span>
                <strong>
                  {{ selectedShift.code }}
                </strong>
                -
                {{ selectedShift.name }}
              </span>

              <span>
                Jam:
                <strong>
                  {{ selectedShift.start_time }}
                  -
                  {{ selectedShift.end_time }}
                </strong>
              </span>
            </div>
          </div>

          <!-- CATATAN -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Catatan
            </label>

            <textarea
              v-model="form.notes"
              rows="4"
              placeholder="Tambahkan catatan jika diperlukan..."
              class="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
            />
          </div>
        </div>

        <!-- FOOTER -->
        <div
          class="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4"
        >
          <BaseButton
            type="button"
            variant="outline"
            :disabled="saving"
            @click="goBack"
          >
            Batal
          </BaseButton>

          <BaseButton
            type="submit"
            :loading="saving"
          >
            {{
              saving
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan Perubahan"
                  : "Simpan Jadwal"
            }}
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";

import {
  ArrowLeft,
  Save,
  Upload,
  UserRound,
  MapPin,
  Clock3,
  FileText,
} from "lucide-vue-next";

const router = useRouter();
const route = useRoute();

/* =========================================================
 * STATE
 * ========================================================= */

const loading = ref(false);
const loadingEmployees = ref(false);
const loadingSchedule = ref(false);

const isEdit = computed(() => !!route.params.id);

const employees = ref<any[]>([]);
const schedule = ref<any>(null);

const form = ref({
  employee_id: "",
  work_schedule_id: "",
  attendance_date: "",
  correction_type: "manual",
  check_in_at: "",
  check_out_at: "",
  status: "present",
  location_type: "branch",
  location_id: "",
  reason: "",
});

const attachment = ref<File | null>(null);

/* =========================================================
 * OPTIONS
 * ========================================================= */

const employeeOptions = computed(() =>
  employees.value.map((employee: any) => ({
    value: String(employee.id),
    label: employee.employee_number
      ? `${employee.employee_number} - ${employee.name}`
      : employee.name,
  }))
);

const correctionTypeOptions = [
  {
    value: "manual",
    label: "Input Absensi Manual",
  },
  {
    value: "check_in",
    label: "Koreksi Check-In",
  },
  {
    value: "check_out",
    label: "Koreksi Check-Out",
  },
  {
    value: "change",
    label: "Perubahan Absensi",
  },
];

const statusOptions = [
  {
    value: "present",
    label: "Hadir",
  },
  {
    value: "late",
    label: "Terlambat",
  },
  {
    value: "izin",
    label: "Izin",
  },
  {
    value: "sick",
    label: "Sakit",
  },
  {
    value: "wfh",
    label: "WFH",
  },
  {
    value: "dinas",
    label: "Dinas",
  },
  {
    value: "cuti",
    label: "Cuti",
  },
  {
    value: "alpa",
    label: "Alpa",
  },
  {
    value: "holiday",
    label: "Libur",
  },
];

const locationTypeOptions = [
  {
    value: "branch",
    label: "Cabang",
  },
  {
    value: "area",
    label: "Area",
  },
  {
    value: "office",
    label: "Kantor",
  },
];

/* =========================================================
 * SELECTED EMPLOYEE
 * ========================================================= */

const selectedEmployee = computed(() => {
  return employees.value.find(
    (item) =>
      String(item.id) ===
      String(form.value.employee_id)
  );
});

const employeeArea = computed(() => {
  return (
    selectedEmployee.value?.area?.name ??
    "-"
  );
});

const employeeBranch = computed(() => {
  return (
    selectedEmployee.value?.branch?.name ??
    "-"
  );
});

const employeePosition = computed(() => {
  return (
    selectedEmployee.value?.position?.name ??
    "-"
  );
});

const employeeName = computed(() => {
  return (
    selectedEmployee.value?.name ??
    "-"
  );
});

const employeeNumber = computed(() => {
  return (
    selectedEmployee.value?.employee_number ??
    "-"
  );
});

/* =========================================================
 * DATE
 * ========================================================= */

function today() {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/* =========================================================
 * DATETIME
 * ========================================================= */

function formatDateTimeLocal(
  value: string | null
) {
  if (!value) return "";

  const date = new Date(value);

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  const hours = String(
    date.getHours()
  ).padStart(2, "0");

  const minutes = String(
    date.getMinutes()
  ).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/* =========================================================
 * NORMALIZE EMPLOYEE RESPONSE
 * ========================================================= */

function normalizeEmployeeResponse(
  responseData: any
): any[] {
  // Jika API langsung mengembalikan array
  if (Array.isArray(responseData)) {
    return responseData;
  }

  // Laravel paginator:
  // response.data.data.data
  if (
    Array.isArray(
      responseData?.data?.data
    )
  ) {
    return responseData.data.data;
  }

  // Jika response.data.data sudah berupa array
  if (
    Array.isArray(
      responseData?.data
    )
  ) {
    return responseData.data;
  }

  return [];
}

/* =========================================================
 * NORMALIZE SCHEDULE RESPONSE
 * ========================================================= */

function normalizeScheduleResponse(
  responseData: any
): any[] {
  if (Array.isArray(responseData)) {
    return responseData;
  }

  if (
    Array.isArray(
      responseData?.data?.data
    )
  ) {
    return responseData.data.data;
  }

  if (
    Array.isArray(
      responseData?.data
    )
  ) {
    return responseData.data;
  }

  return [];
}

/* =========================================================
 * LOCATION
 * ========================================================= */

function syncLocationFromEmployee() {
  if (!selectedEmployee.value) {
    form.value.location_id = "";
    return;
  }

  if (
    form.value.location_type ===
    "branch"
  ) {
    form.value.location_id =
      selectedEmployee.value.branch?.id
        ? String(
            selectedEmployee.value.branch.id
          )
        : "";

    return;
  }

  if (
    form.value.location_type ===
    "area"
  ) {
    form.value.location_id =
      selectedEmployee.value.area?.id
        ? String(
            selectedEmployee.value.area.id
          )
        : "";

    return;
  }

  if (
    form.value.location_type ===
    "office"
  ) {
    form.value.location_id = "";
  }
}

function handleLocationTypeChange() {
  syncLocationFromEmployee();
}

/* =========================================================
 * LOAD EMPLOYEES
 * ========================================================= */

async function loadEmployees() {
  loadingEmployees.value = true;

  employees.value = [];

  try {
    const response = await api.get(
      "/employees",
      {
        params: {
          page: 1,
          per_page: 1000,
        },
      }
    );

    console.log(
      "Response employees:",
      response.data
    );

    const result =
      normalizeEmployeeResponse(
        response.data
      );

    employees.value = result;

    console.log(
      "Employees berhasil dimuat:",
      employees.value
    );

    console.log(
      "Employee options:",
      employeeOptions.value
    );
  } catch (error: any) {
    console.error(
      "Gagal mengambil data karyawan:",
      error
    );

    employees.value = [];

    const status =
      error.response?.status;

    if (status === 401) {
      alert(
        "Sesi login telah berakhir. Silakan login kembali."
      );
    } else if (status === 403) {
      alert(
        "Anda tidak memiliki izin untuk melihat data karyawan."
      );
    } else if (status === 404) {
      alert(
        "Endpoint data karyawan tidak ditemukan."
      );
    } else {
      alert(
        error.response?.data?.message ??
          "Gagal mengambil data karyawan."
      );
    }
  } finally {
    loadingEmployees.value = false;
  }
}

/* =========================================================
 * LOAD SCHEDULE
 * ========================================================= */

async function loadSchedule() {
  schedule.value = null;

  if (
    !form.value.employee_id ||
    !form.value.attendance_date
  ) {
    form.value.work_schedule_id = "";
    return;
  }

  loadingSchedule.value = true;

  try {
    const response = await api.get(
      "/hr/schedules",
      {
        params: {
          employee_id:
            form.value.employee_id,
          date:
            form.value.attendance_date,
        },
      }
    );

    console.log(
      "Response schedule:",
      response.data
    );

    const schedules =
      normalizeScheduleResponse(
        response.data
      );

    schedule.value =
      schedules[0] ?? null;

    if (schedule.value?.id) {
      form.value.work_schedule_id =
        String(
          schedule.value.id
        );
    } else {
      form.value.work_schedule_id = "";
    }
  } catch (error) {
    console.error(
      "Gagal mengambil jadwal:",
      error
    );

    schedule.value = null;

    form.value.work_schedule_id = "";
  } finally {
    loadingSchedule.value = false;
  }
}

/* =========================================================
 * EVENTS
 * ========================================================= */

function handleEmployeeChange() {
  syncLocationFromEmployee();

  loadSchedule();
}

function handleDateChange() {
  loadSchedule();
}

function handleAttachment(
  event: Event
) {
  const target =
    event.target as HTMLInputElement;

  const file =
    target.files?.[0] ?? null;

  if (!file) {
    attachment.value = null;
    return;
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "application/pdf",
  ];

  if (
    !allowedTypes.includes(
      file.type
    )
  ) {
    alert(
      "Format file harus JPG, PNG, atau PDF."
    );

    target.value = "";
    attachment.value = null;

    return;
  }

  if (
    file.size >
    5 * 1024 * 1024
  ) {
    alert(
      "Ukuran file maksimal 5 MB."
    );

    target.value = "";
    attachment.value = null;

    return;
  }

  attachment.value = file;
}

/* =========================================================
 * BACK
 * ========================================================= */

function back() {
  router.push({
    name: "attendance-corrections",
  });
}

/* =========================================================
 * LOAD EDIT DATA
 * ========================================================= */

async function loadEditData() {
  if (!isEdit.value) {
    form.value.attendance_date =
      today();

    return;
  }

  loading.value = true;

  try {
    const response =
      await api.get(
        `/attendance/corrections/${route.params.id}`
      );

    const data =
      response.data?.data ??
      response.data;

    form.value = {
      employee_id:
        String(
          data.employee_id ??
            ""
        ),

      work_schedule_id:
        data.work_schedule_id
          ? String(
              data.work_schedule_id
            )
          : "",

      attendance_date:
        data.attendance_date
          ? String(
              data.attendance_date
            ).slice(0, 10)
          : "",

      correction_type:
        data.correction_type ??
        "manual",

      check_in_at:
        formatDateTimeLocal(
          data.check_in_at
        ),

      check_out_at:
        formatDateTimeLocal(
          data.check_out_at
        ),

      status:
        data.status ??
        "present",

      location_type:
        data.location_type ??
        "branch",

      location_id:
        data.location_id
          ? String(
              data.location_id
            )
          : "",

      reason:
        data.reason ?? "",
    };

    await loadSchedule();

    syncLocationFromEmployee();
  } catch (error: any) {
    console.error(
      "Gagal mengambil data koreksi:",
      error
    );

    alert(
      error.response?.data?.message ??
        "Gagal mengambil data koreksi."
    );

    back();
  } finally {
    loading.value = false;
  }
}

/* =========================================================
 * SUBMIT
 * ========================================================= */

async function submit() {
  if (
    !form.value.employee_id
  ) {
    alert(
      "Karyawan wajib dipilih."
    );

    return;
  }

  if (
    !form.value.attendance_date
  ) {
    alert(
      "Tanggal absensi wajib diisi."
    );

    return;
  }

  if (
    !form.value.check_in_at &&
    !form.value.check_out_at
  ) {
    alert(
      "Check-In atau Check-Out wajib diisi."
    );

    return;
  }

  if (
    form.value.check_in_at &&
    form.value.check_out_at
  ) {
    const checkIn =
      new Date(
        form.value.check_in_at
      ).getTime();

    const checkOut =
      new Date(
        form.value.check_out_at
      ).getTime();

    if (
      checkOut < checkIn
    ) {
      alert(
        "Check-Out tidak boleh lebih awal dari Check-In."
      );

      return;
    }
  }

  if (
    !form.value.reason.trim()
  ) {
    alert(
      "Alasan / keterangan wajib diisi."
    );

    return;
  }

  loading.value = true;

  try {
    /*
     * Pastikan lokasi mengikuti
     * karyawan yang dipilih.
     */
    syncLocationFromEmployee();

    const formData =
      new FormData();

    /* EMPLOYEE */
    formData.append(
      "employee_id",
      String(
        form.value.employee_id
      )
    );

    /* WORK SCHEDULE */
    if (
      form.value.work_schedule_id
    ) {
      formData.append(
        "work_schedule_id",
        String(
          form.value.work_schedule_id
        )
      );
    }

    /* DATE */
    formData.append(
      "attendance_date",
      form.value.attendance_date
    );

    /* CORRECTION TYPE */
    formData.append(
      "correction_type",
      form.value.correction_type
    );

    /* CHECK IN */
    if (
      form.value.check_in_at
    ) {
      formData.append(
        "check_in_at",
        form.value.check_in_at
      );
    }

    /* CHECK OUT */
    if (
      form.value.check_out_at
    ) {
      formData.append(
        "check_out_at",
        form.value.check_out_at
      );
    }

    /* STATUS */
    formData.append(
      "status",
      form.value.status
    );

    /* LOCATION TYPE */
    if (
      form.value.location_type
    ) {
      formData.append(
        "location_type",
        form.value.location_type
      );
    }

    /* LOCATION ID */
    if (
      form.value.location_id
    ) {
      formData.append(
        "location_id",
        String(
          form.value.location_id
        )
      );
    }

    /* REASON */
    formData.append(
      "reason",
      form.value.reason.trim()
    );

    /* ATTACHMENT */
    if (attachment.value) {
      formData.append(
        "attachment",
        attachment.value
      );
    }

    /* =====================================================
     * EDIT
     * ===================================================== */

    if (isEdit.value) {
      formData.append(
        "_method",
        "PUT"
      );

      await api.post(
        `/attendance/corrections/${route.params.id}`,
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );
    }

    /* =====================================================
     * CREATE
     * ===================================================== */

    else {
      await api.post(
        "/attendance/corrections",
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );
    }

    alert(
      isEdit.value
        ? "Pengajuan berhasil diperbarui."
        : "Absensi manual berhasil diajukan dan menunggu persetujuan."
    );

    back();
  } catch (error: any) {
    console.error(
      "Gagal menyimpan koreksi:",
      error
    );

    const errors =
      error.response?.data?.errors;

    if (errors) {
      const firstError =
        Object.values(errors)[0];

      alert(
        Array.isArray(
          firstError
        )
          ? String(
              firstError[0]
            )
          : String(
              firstError
            )
      );
    } else {
      alert(
        error.response?.data?.message ??
          "Gagal menyimpan pengajuan."
      );
    }
  } finally {
    loading.value = false;
  }
}

/* =========================================================
 * MOUNTED
 * ========================================================= */

onMounted(async () => {
  await loadEmployees();

  await loadEditData();
});
</script>

<template>
  <div
    class="mx-auto max-w-5xl space-y-6"
  >
    <!-- =====================================================
         HEADER
    ====================================================== -->

    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div
        class="flex items-center gap-3"
      >
        <button
          type="button"
          class="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
          @click="back"
        >
          <ArrowLeft :size="18" />
        </button>

        <div>
          <h1
            class="text-xl font-bold text-slate-800"
          >
            {{
              isEdit
                ? "Edit Koreksi Absensi"
                : "Input Absensi Manual"
            }}
          </h1>

          <p
            class="mt-1 text-sm text-slate-500"
          >
            Pengajuan akan diperiksa sebelum masuk ke Data Absensi.
          </p>
        </div>
      </div>
    </div>

    <!-- =====================================================
         DATA KARYAWAN
    ====================================================== -->

    <div
      class="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        class="border-b border-slate-100 px-6 py-5"
      >
        <div
          class="flex items-center gap-3"
        >
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
          >
            <UserRound :size="18" />
          </div>

          <div>
            <h2
              class="font-semibold text-slate-800"
            >
              Data Karyawan
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Pilih karyawan yang absensinya akan dikoreksi.
            </p>
          </div>
        </div>
      </div>

      <div
        class="space-y-5 px-6 py-6"
      >
        <!-- KARYAWAN -->

        <BaseSelect
          v-model="form.employee_id"
          label="Karyawan"
          placeholder="Pilih karyawan"
          :options="employeeOptions"
          :disabled="loadingEmployees"
          @update:model-value="handleEmployeeChange"
        />

        <!-- LOADING -->

        <div
          v-if="loadingEmployees"
          class="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700"
        >
          Memuat data karyawan...
        </div>

        <!-- EMPTY -->

        <div
          v-else-if="!employees.length"
          class="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700"
        >
          Data karyawan tidak ditemukan.
        </div>

        <!-- EMPLOYEE INFO -->

        <div
          v-if="selectedEmployee"
          class="grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          <!-- NAMA -->

          <div
            class="rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p
              class="text-xs text-slate-400"
            >
              Nama Karyawan
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              {{ employeeName }}
            </p>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              {{ employeeNumber }}
            </p>
          </div>

          <!-- JABATAN -->

          <div
            class="rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p
              class="text-xs text-slate-400"
            >
              Jabatan
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              {{ employeePosition }}
            </p>
          </div>

          <!-- AREA -->

          <div
            class="rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p
              class="text-xs text-slate-400"
            >
              Area
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              {{ employeeArea }}
            </p>
          </div>

          <!-- CABANG -->

          <div
            class="rounded-lg border border-slate-200 bg-slate-50 p-4 md:col-span-3"
          >
            <p
              class="text-xs text-slate-400"
            >
              Cabang
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              {{ employeeBranch }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- =====================================================
         DATA ABSENSI
    ====================================================== -->

    <div
      class="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        class="border-b border-slate-100 px-6 py-5"
      >
        <div
          class="flex items-center gap-3"
        >
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
          >
            <Clock3 :size="18" />
          </div>

          <div>
            <h2
              class="font-semibold text-slate-800"
            >
              Data Absensi
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Masukkan waktu absensi sesuai kondisi sebenarnya.
            </p>
          </div>
        </div>
      </div>

      <div
        class="space-y-5 px-6 py-6"
      >
        <!-- TANGGAL + JENIS -->

        <div
          class="grid grid-cols-1 gap-5 md:grid-cols-2"
        >
          <!-- TANGGAL -->

          <div>
            <label
              class="mb-2 block text-sm font-medium text-slate-700"
            >
              Tanggal Absensi
            </label>

            <input
              v-model="form.attendance_date"
              type="date"
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              @change="handleDateChange"
            />
          </div>

          <!-- JENIS KOREKSI -->

          <BaseSelect
            v-model="form.correction_type"
            label="Jenis Koreksi"
            placeholder="Pilih jenis koreksi"
            :options="correctionTypeOptions"
          />
        </div>

        <!-- LOADING JADWAL -->

        <div
          v-if="loadingSchedule"
          class="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700"
        >
          Mencari jadwal kerja karyawan...
        </div>

        <!-- JADWAL -->

        <div
          v-if="schedule"
          class="rounded-lg border border-emerald-100 bg-emerald-50 p-4"
        >
          <p
            class="text-xs font-medium text-emerald-600"
          >
            Jadwal Kerja
          </p>

          <div
            class="mt-2 flex flex-col gap-1 text-sm text-emerald-800 sm:flex-row sm:items-center sm:gap-4"
          >
            <span>
              Shift:

              <strong>
                {{
                  schedule.shift?.name ??
                  "-"
                }}
              </strong>
            </span>

            <span>
              Jam:

              <strong>
                {{
                  schedule.shift?.start_time ??
                  "-"
                }}

                -

                {{
                  schedule.shift?.end_time ??
                  "-"
                }}
              </strong>
            </span>
          </div>
        </div>

        <!-- CHECK IN / CHECK OUT -->

        <div
          class="grid grid-cols-1 gap-5 md:grid-cols-2"
        >
          <!-- CHECK IN -->

          <div>
            <label
              class="mb-2 block text-sm font-medium text-slate-700"
            >
              Check-In
            </label>

            <input
              v-model="form.check_in_at"
              type="datetime-local"
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <!-- CHECK OUT -->

          <div>
            <label
              class="mb-2 block text-sm font-medium text-slate-700"
            >
              Check-Out
            </label>

            <input
              v-model="form.check_out_at"
              type="datetime-local"
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <!-- STATUS -->

        <BaseSelect
          v-model="form.status"
          label="Status Absensi"
          placeholder="Pilih status absensi"
          :options="statusOptions"
        />
      </div>
    </div>

    <!-- =====================================================
         LOKASI ABSENSI
    ====================================================== -->

    <div
      class="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        class="border-b border-slate-100 px-6 py-5"
      >
        <div
          class="flex items-center gap-3"
        >
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600"
          >
            <MapPin :size="18" />
          </div>

          <div>
            <h2
              class="font-semibold text-slate-800"
            >
              Lokasi Absensi
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Absensi manual tidak menggunakan GPS.
            </p>
          </div>
        </div>
      </div>

      <div
        class="space-y-5 px-6 py-6"
      >
        <!-- INFO -->

        <div
          class="rounded-lg border border-amber-100 bg-amber-50 p-4 text-sm leading-6 text-amber-700"
        >
          Input manual tidak akan membuat koordinat GPS palsu.
          Lokasi hanya digunakan untuk mencatat lokasi kerja karyawan.
        </div>

        <!-- JENIS LOKASI -->

        <BaseSelect
          v-model="form.location_type"
          label="Jenis Lokasi"
          placeholder="Pilih jenis lokasi"
          :options="locationTypeOptions"
          @update:model-value="handleLocationTypeChange"
        />

        <!-- LOKASI KARYAWAN -->

        <div
          class="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <!-- AREA -->

          <div
            class="rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p
              class="text-xs text-slate-400"
            >
              Area Karyawan
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              {{ employeeArea }}
            </p>
          </div>

          <!-- CABANG -->

          <div
            class="rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p
              class="text-xs text-slate-400"
            >
              Cabang Karyawan
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-700"
            >
              {{ employeeBranch }}
            </p>
          </div>
        </div>

        <!-- LOCATION ID -->

        <input
          v-model="form.location_id"
          type="hidden"
        />
      </div>
    </div>

    <!-- =====================================================
         KETERANGAN
    ====================================================== -->

    <div
      class="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        class="border-b border-slate-100 px-6 py-5"
      >
        <div
          class="flex items-center gap-3"
        >
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-600"
          >
            <FileText :size="18" />
          </div>

          <div>
            <h2
              class="font-semibold text-slate-800"
            >
              Keterangan
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Jelaskan alasan input atau koreksi absensi.
            </p>
          </div>
        </div>
      </div>

      <div
        class="space-y-5 px-6 py-6"
      >
        <!-- ALASAN -->

        <div>
          <label
            class="mb-2 block text-sm font-medium text-slate-700"
          >
            Alasan / Keterangan
            <span class="text-red-500">
              *
            </span>
          </label>

          <textarea
            v-model="form.reason"
            rows="4"
            placeholder="Contoh: Karyawan hadir tetapi lupa melakukan check-in melalui aplikasi."
            class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm leading-6 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <!-- LAMPIRAN -->

        <div>
          <label
            class="mb-2 block text-sm font-medium text-slate-700"
          >
            Lampiran
          </label>

          <label
            class="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 transition hover:border-blue-400 hover:bg-blue-50"
          >
            <Upload
              :size="18"
              class="text-slate-400"
            />

            <div>
              <p
                class="text-sm font-medium text-slate-700"
              >
                Pilih file
              </p>

              <p
                class="mt-1 text-xs text-slate-400"
              >
                JPG, PNG, atau PDF maksimal 5 MB
              </p>
            </div>

            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              class="hidden"
              @change="handleAttachment"
            />
          </label>

          <p
            v-if="attachment"
            class="mt-2 text-xs text-blue-600"
          >
            File:
            {{ attachment.name }}
          </p>
        </div>
      </div>
    </div>

    <!-- =====================================================
         ACTION
    ====================================================== -->

    <div
      class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"
    >
      <BaseButton
        variant="secondary"
        :disabled="loading"
        @click="back"
      >
        Batal
      </BaseButton>

      <BaseButton
        variant="primary"
        :loading="loading"
        @click="submit"
      >
        <Save :size="16" />

        {{
          isEdit
            ? "Simpan Perubahan"
            : "Ajukan Absensi"
        }}
      </BaseButton>
    </div>
  </div>
</template>
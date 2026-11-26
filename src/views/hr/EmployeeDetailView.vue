<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ArrowLeft,
  Pencil,
  UserRound,
  BriefcaseBusiness,
  Wallet,
  CalendarDays,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  Clock3,
  Building2,
} from "lucide-vue-next";
import api from "@/services/api";

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const error = ref("");

const employee = ref<any>(null);

const employeeId = computed(() => Number(route.params.id));

/* =========================================================
   STATUS
========================================================= */

const statusLabels: Record<string, string> = {
  training: "Training",
  probation: "Probation",
  active: "Aktif",
  resigned: "Resign",
  terminated: "Diberhentikan",
};

const statusClasses: Record<string, string> = {
  training: "bg-amber-50 text-amber-700 border-amber-200",
  probation: "bg-blue-50 text-blue-700 border-blue-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  resigned: "bg-slate-100 text-slate-600 border-slate-200",
  terminated: "bg-red-50 text-red-700 border-red-200",
};

const statusLabel = computed(() => {
  const status =
    employee.value?.employment_status ??
    employee.value?.status;

  return statusLabels[status] ?? status ?? "-";
});

const statusClass = computed(() => {
  const status =
    employee.value?.employment_status ??
    employee.value?.status;

  return (
    statusClasses[status] ??
    "bg-slate-50 text-slate-600 border-slate-200"
  );
});

/* =========================================================
   FORMAT
========================================================= */

function formatDate(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatCurrency(value?: string | number | null) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Rp0";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

/* =========================================================
   EMPLOYEE
========================================================= */

function editEmployee() {
  router.push(
    `/hr/employees/${employeeId.value}/edit`
  );
}

async function loadEmployee() {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get(
      `/employees/${employeeId.value}`
    );

    employee.value = response.data.data;
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil detail data karyawan.";
  } finally {
    loading.value = false;
  }
}

/* =========================================================
   SALARY HISTORY
========================================================= */

const salaryHistories = computed(() => {
  const histories =
    employee.value?.salary_histories ?? [];

  return [...histories].sort(
    (a: any, b: any) =>
      new Date(b.effective_date).getTime() -
      new Date(a.effective_date).getTime()
  );
});

const latestSalary = computed(() => {
  return salaryHistories.value[0] ?? null;
});

/* =========================================================
   POSITION HISTORY
========================================================= */

const positionHistories = computed(() => {
  const histories =
    employee.value?.position_histories ?? [];

  return [...histories].sort(
    (a: any, b: any) =>
      new Date(b.start_date).getTime() -
      new Date(a.start_date).getTime()
  );
});

/* =========================================================
   PLACEMENT HISTORY
========================================================= */

const placementHistories = computed(() => {
  const histories =
    employee.value?.placement_histories ?? [];

  return [...histories].sort(
    (a: any, b: any) =>
      new Date(b.start_date).getTime() -
      new Date(a.start_date).getTime()
  );
});

onMounted(loadEmployee);
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">

    <!-- =====================================================
         HEADER
    ====================================================== -->
    <div
      class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div>
        <button
          type="button"
          @click="router.push('/hr/employees')"
          class="mb-3 flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-800"
        >
          <ArrowLeft :size="17" />
          Kembali ke Data Karyawan
        </button>

        <h1 class="text-2xl font-bold text-slate-800">
          Detail Karyawan
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Informasi lengkap data karyawan Home Custom Indonesia.
        </p>
      </div>

      <button
        v-if="employee"
        type="button"
        @click="editEmployee"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Pencil :size="16" />
        Edit Karyawan
      </button>
    </div>

    <!-- =====================================================
         LOADING
    ====================================================== -->
    <div
      v-if="loading"
      class="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500 shadow-sm"
    >
      <RefreshCw
        :size="20"
        class="animate-spin"
      />
      Memuat detail karyawan...
    </div>

    <!-- =====================================================
         ERROR
    ====================================================== -->
    <div
      v-else-if="error"
      class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <template v-else-if="employee">

      <!-- ===================================================
           PROFIL
      ==================================================== -->
      <section
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex items-center gap-4">

            <div
              class="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"
            >
              <UserRound :size="30" />
            </div>

            <div>
              <h2
                class="text-xl font-bold text-slate-800"
              >
                {{ employee.name || "-" }}
              </h2>

              <p class="mt-1 text-sm text-slate-500">
                {{
                  employee.employee_number ||
                  employee.employee_code ||
                  "-"
                }}
              </p>

              <p class="mt-1 text-sm font-medium text-slate-600">
                {{
                  employee.position?.name ||
                  "Jabatan belum ditentukan"
                }}
              </p>
            </div>
          </div>

          <span
            class="inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-semibold"
            :class="statusClass"
          >
            {{ statusLabel }}
          </span>
        </div>
      </section>

      <!-- ===================================================
           INFORMASI PRIBADI + PEKERJAAN
      ==================================================== -->
      <div
        class="grid grid-cols-1 gap-5 lg:grid-cols-2"
      >

        <!-- INFORMASI PRIBADI -->
        <section
          class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div
            class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4"
          >
            <UserRound
              class="text-slate-500"
              :size="20"
            />

            <h3
              class="font-semibold text-slate-800"
            >
              Informasi Pribadi
            </h3>
          </div>

          <div class="space-y-4 text-sm">

            <div>
              <p class="text-xs text-slate-400">
                Nama Lengkap
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                {{ employee.name || "-" }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                NIK
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                {{
                  employee.identity_number ||
                  employee.nik ||
                  "-"
                }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Jenis Kelamin
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                {{
                  employee.gender === "male"
                    ? "Laki-laki"
                    : employee.gender === "female"
                    ? "Perempuan"
                    : "-"
                }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Tempat, Tanggal Lahir
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                <template
                  v-if="employee.birth_place"
                >
                  {{ employee.birth_place }},
                </template>

                {{ formatDate(employee.birth_date) }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Email
              </p>

              <p
                class="mt-1 flex items-center gap-2 font-medium text-slate-700"
              >
                <Mail
                  :size="15"
                  class="text-slate-400"
                />

                {{ employee.email || "-" }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Nomor HP
              </p>

              <p
                class="mt-1 flex items-center gap-2 font-medium text-slate-700"
              >
                <Phone
                  :size="15"
                  class="text-slate-400"
                />

                {{ employee.phone || "-" }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Alamat
              </p>

              <p
                class="mt-1 flex items-start gap-2 font-medium text-slate-700"
              >
                <MapPin
                  :size="15"
                  class="mt-0.5 shrink-0 text-slate-400"
                />

                {{ employee.address || "-" }}
              </p>
            </div>

          </div>
        </section>

        <!-- INFORMASI PEKERJAAN -->
        <section
          class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div
            class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4"
          >
            <BriefcaseBusiness
              class="text-slate-500"
              :size="20"
            />

            <h3
              class="font-semibold text-slate-800"
            >
              Informasi Pekerjaan
            </h3>
          </div>

          <div class="space-y-4 text-sm">

            <div>
              <p class="text-xs text-slate-400">
                Jabatan
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                {{
                  employee.position?.name ||
                  "-"
                }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Area
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                {{
                  employee.area?.name ||
                  "-"
                }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Cabang
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                {{
                  employee.branch?.name ||
                  "-"
                }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Tanggal Masuk
              </p>

              <p
                class="mt-1 flex items-center gap-2 font-medium text-slate-700"
              >
                <CalendarDays
                  :size="15"
                  class="text-slate-400"
                />

                {{ formatDate(employee.join_date) }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Tanggal Akhir Kerja
              </p>

              <p
                class="mt-1 font-medium text-slate-700"
              >
                {{ formatDate(employee.end_date) }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">
                Catatan HR
              </p>

              <p
                class="mt-1 whitespace-pre-line font-medium text-slate-700"
              >
                {{ employee.notes || "-" }}
              </p>
            </div>

          </div>
        </section>
      </div>

      <!-- ===================================================
           RIWAYAT JABATAN
      ==================================================== -->
      <section
        class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 p-5"
        >
          <div class="flex items-center gap-3">

            <div
              class="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600"
            >
              <BriefcaseBusiness :size="20" />
            </div>

            <div>
              <h3
                class="font-semibold text-slate-800"
              >
                Riwayat Jabatan
              </h3>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                Riwayat perubahan jabatan karyawan.
              </p>
            </div>

          </div>
        </div>

        <div class="overflow-x-auto">

          <table
            class="w-full min-w-[800px] text-left text-sm"
          >
            <thead
              class="bg-slate-50 text-xs text-slate-500"
            >
              <tr>
                <th class="px-5 py-3">
                  Jabatan
                </th>

                <th class="px-5 py-3">
                  Mulai
                </th>

                <th class="px-5 py-3">
                  Selesai
                </th>

                <th class="px-5 py-3">
                  Diubah Oleh
                </th>

                <th class="px-5 py-3">
                  Keterangan
                </th>
              </tr>
            </thead>

            <tbody
              class="divide-y divide-slate-100"
            >

              <tr
                v-if="positionHistories.length === 0"
              >
                <td
                  colspan="5"
                  class="px-5 py-10 text-center text-slate-400"
                >
                  Belum ada riwayat jabatan.
                </td>
              </tr>

              <tr
                v-for="(history, index) in positionHistories"
                :key="history.id ?? index"
                class="hover:bg-slate-50"
              >

                <td class="px-5 py-3">
                  <div
                    class="font-medium text-slate-800"
                  >
                    {{
                      history.position?.name ||
                      "-"
                    }}
                  </div>

                  <div
                    v-if="history.position?.code"
                    class="mt-1 text-xs text-slate-400"
                  >
                    {{
                      history.position.code
                    }}
                  </div>
                </td>

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    formatDate(
                      history.start_date
                    )
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    history.end_date
                      ? formatDate(
                          history.end_date
                        )
                      : "Sekarang"
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    history.changed_by?.name ||
                    "-"
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    history.notes || "-"
                  }}
                </td>

              </tr>

            </tbody>
          </table>

        </div>
      </section>

      <!-- ===================================================
           RIWAYAT PENEMPATAN
      ==================================================== -->
      <section
        class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 p-5"
        >
          <div class="flex items-center gap-3">

            <div
              class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
            >
              <MapPin :size="20" />
            </div>

            <div>
              <h3
                class="font-semibold text-slate-800"
              >
                Riwayat Penempatan
              </h3>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                Riwayat perpindahan area dan cabang karyawan.
              </p>
            </div>

          </div>
        </div>

        <div class="overflow-x-auto">

          <table
            class="w-full min-w-[800px] text-left text-sm"
          >
            <thead
              class="bg-slate-50 text-xs text-slate-500"
            >
              <tr>
                <th class="px-5 py-3">
                  Area
                </th>

                <th class="px-5 py-3">
                  Cabang
                </th>

                <th class="px-5 py-3">
                  Mulai
                </th>

                <th class="px-5 py-3">
                  Selesai
                </th>

                <th class="px-5 py-3">
                  Diubah Oleh
                </th>
              </tr>
            </thead>

            <tbody
              class="divide-y divide-slate-100"
            >

              <tr
                v-if="placementHistories.length === 0"
              >
                <td
                  colspan="5"
                  class="px-5 py-10 text-center text-slate-400"
                >
                  Belum ada riwayat penempatan.
                </td>
              </tr>

              <tr
                v-for="(history, index) in placementHistories"
                :key="history.id ?? index"
                class="hover:bg-slate-50"
              >

                <td class="px-5 py-3">
                  <div
                    class="font-medium text-slate-800"
                  >
                    {{
                      history.area?.name ||
                      "-"
                    }}
                  </div>

                  <div
                    v-if="history.area?.code"
                    class="mt-1 text-xs text-slate-400"
                  >
                    {{
                      history.area.code
                    }}
                  </div>
                </td>

                <td class="px-5 py-3">
                  <div
                    class="font-medium text-slate-800"
                  >
                    {{
                      history.branch?.name ||
                      "-"
                    }}
                  </div>

                  <div
                    v-if="history.branch?.code"
                    class="mt-1 text-xs text-slate-400"
                  >
                    {{
                      history.branch.code
                    }}
                  </div>
                </td>

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    formatDate(
                      history.start_date
                    )
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    history.end_date
                      ? formatDate(
                          history.end_date
                        )
                      : "Sekarang"
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    history.changed_by?.name ||
                    "-"
                  }}
                </td>

              </tr>

            </tbody>
          </table>

        </div>
      </section>

      <!-- ===================================================
           INFORMASI GAJI TERAKHIR
      ==================================================== -->
      <section
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4"
        >
          <Wallet
            class="text-slate-500"
            :size="20"
          />

          <div>
            <h3
              class="font-semibold text-slate-800"
            >
              Informasi Gaji Terakhir
            </h3>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Berdasarkan riwayat gaji yang tersimpan.
            </p>
          </div>
        </div>

        <div
          v-if="latestSalary"
          class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >

          <div
            class="rounded-lg bg-slate-50 p-4"
          >
            <p class="text-xs text-slate-500">
              Gaji Pokok
            </p>

            <p
              class="mt-2 font-semibold text-slate-800"
            >
              {{
                formatCurrency(
                  latestSalary.basic_salary
                )
              }}
            </p>
          </div>

          <div
            class="rounded-lg bg-slate-50 p-4"
          >
            <p class="text-xs text-slate-500">
              Tunjangan Jabatan
            </p>

            <p
              class="mt-2 font-semibold text-slate-800"
            >
              {{
                formatCurrency(
                  latestSalary.position_allowance
                )
              }}
            </p>
          </div>

          <div
            class="rounded-lg bg-slate-50 p-4"
          >
            <p class="text-xs text-slate-500">
              Tunjangan Transport
            </p>

            <p
              class="mt-2 font-semibold text-slate-800"
            >
              {{
                formatCurrency(
                  latestSalary.transport_allowance
                )
              }}
            </p>
          </div>

          <div
            class="rounded-lg bg-slate-50 p-4"
          >
            <p class="text-xs text-slate-500">
              Tunjangan Pulsa
            </p>

            <p
              class="mt-2 font-semibold text-slate-800"
            >
              {{
                formatCurrency(
                  latestSalary.phone_allowance
                )
              }}
            </p>
          </div>

        </div>

        <p
          v-else
          class="text-sm text-slate-400"
        >
          Belum ada informasi gaji yang tersimpan.
        </p>
      </section>

      <!-- ===================================================
           RIWAYAT PERUBAHAN GAJI
      ==================================================== -->
      <section
        class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 p-5"
        >
          <div class="flex items-center gap-3">

            <div
              class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
            >
              <Wallet :size="20" />
            </div>

            <div>
              <h3
                class="font-semibold text-slate-800"
              >
                Riwayat Perubahan Gaji
              </h3>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                Daftar perubahan komponen gaji karyawan.
              </p>
            </div>

          </div>
        </div>

        <div class="overflow-x-auto">

          <table
            class="w-full min-w-[800px] text-left text-sm"
          >
            <thead
              class="bg-slate-50 text-xs text-slate-500"
            >
              <tr>
                <th class="px-5 py-3">
                  Tanggal Efektif
                </th>

                <th class="px-5 py-3">
                  Gaji Pokok
                </th>

                <th class="px-5 py-3">
                  Tunjangan Jabatan
                </th>

                <th class="px-5 py-3">
                  Transport
                </th>

                <th class="px-5 py-3">
                  Pulsa
                </th>
              </tr>
            </thead>

            <tbody
              class="divide-y divide-slate-100"
            >

              <tr
                v-if="salaryHistories.length === 0"
              >
                <td
                  colspan="5"
                  class="px-5 py-10 text-center text-slate-400"
                >
                  Belum ada riwayat perubahan gaji.
                </td>
              </tr>

              <tr
                v-for="(salary, index) in salaryHistories"
                :key="salary.id ?? index"
                class="hover:bg-slate-50"
              >

                <td
                  class="px-5 py-3 text-slate-600"
                >
                  {{
                    formatDate(
                      salary.effective_date
                    )
                  }}
                </td>

                <td
                  class="px-5 py-3 font-medium text-slate-700"
                >
                  {{
                    formatCurrency(
                      salary.basic_salary
                    )
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-700"
                >
                  {{
                    formatCurrency(
                      salary.position_allowance
                    )
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-700"
                >
                  {{
                    formatCurrency(
                      salary.transport_allowance
                    )
                  }}
                </td>

                <td
                  class="px-5 py-3 text-slate-700"
                >
                  {{
                    formatCurrency(
                      salary.phone_allowance
                    )
                  }}
                </td>

              </tr>

            </tbody>
          </table>

        </div>
      </section>

    </template>
  </div>
</template>
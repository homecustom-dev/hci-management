<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
} from "vue";

import {
  ArrowLeft,
  MapPin,
  RefreshCw,
  Save,
} from "lucide-vue-next";

import {
  useRoute,
  useRouter,
} from "vue-router";

import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";

/* =========================================================
   TYPES
========================================================= */

interface Employee {
  id: number;
  employee_number?: string;
  name: string;

  position?: {
    id?: number;
    name: string;
  } | null;

  area?: {
    id?: number;
    name: string;
  } | null;

  branch?: {
    id?: number;
    name: string;
  } | null;
}

interface Position {
  id: number;
  code?: string;
  name: string;
  is_active?: boolean;
}

interface Area {
  id: number;
  name: string;
}

interface Branch {
  id: number;
  name: string;
  area_id?: number | null;
}

interface Placement {
  id?: number;

  employee_id: number | null;
  position_id: number | null;
  area_id: number | null;
  branch_id: number | null;

  start_date: string;
  end_date: string | null;

  notes: string | null;

  employee?: Employee | null;

  position?: Position | null;

  area?: Area | null;

  branch?: Branch | null;
}

/* =========================================================
   ROUTER
========================================================= */

const router = useRouter();
const route = useRoute();

/* =========================================================
   STATE
========================================================= */

const employees = ref<Employee[]>([]);
const positions = ref<Position[]>([]);
const areas = ref<Area[]>([]);
const branches = ref<Branch[]>([]);

const currentPlacement = ref<Placement | null>(null);

const loading = ref(false);
const saving = ref(false);

const errorMessage = ref("");

/* =========================================================
   FORM
========================================================= */

const form = ref({
  employee_id: null as number | null,

  position_id: null as number | null,

  area_id: null as number | null,

  branch_id: null as number | null,

  start_date:
    new Date()
      .toISOString()
      .slice(0, 10),

  end_date: null as string | null,

  notes: "",
});

/* =========================================================
   EDIT MODE
========================================================= */

const isEdit = computed(() => {
  return Boolean(route.params.id);
});

/* =========================================================
   OPTIONS
========================================================= */

const employeeOptions = computed(() =>
  employees.value.map((item) => ({
    value: item.id,
    label: item.employee_number
      ? `${item.employee_number} - ${item.name}`
      : item.name,
  }))
);

const positionOptions = computed(() =>
  positions.value
    .filter(
      (item) =>
        item.is_active !== false
    )
    .map((item) => ({
      value: item.id,
      label: item.code
        ? `${item.code} - ${item.name}`
        : item.name,
    }))
);

const areaOptions = computed(() =>
  areas.value.map((item) => ({
    value: item.id,
    label: item.name,
  }))
);

const filteredBranches = computed(() => {
  if (!form.value.area_id) {
    return branches.value;
  }

  return branches.value.filter(
    (branch) =>
      Number(branch.area_id) ===
      Number(form.value.area_id)
  );
});

const branchOptions = computed(() =>
  filteredBranches.value.map(
    (item) => ({
      value: item.id,
      label: item.name,
    })
  )
);

/* =========================================================
   EXTRACT RESPONSE
========================================================= */

function extractList<T>(
  response: any
): T[] {
  const data =
    response?.data?.data;

  /*
   * Response biasa:
   *
   * {
   *   data: [...]
   * }
   */
  if (Array.isArray(data)) {
    return data;
  }

  /*
   * Response pagination:
   *
   * {
   *   data: {
   *      data: [...]
   *   }
   * }
   */
  if (
    data &&
    Array.isArray(data.data)
  ) {
    return data.data;
  }

  return [];
}

/* =========================================================
   LOAD EMPLOYEES
========================================================= */

async function loadEmployees() {
  const response =
    await api.get(
      "/employees",
      {
        params: {
          per_page: 100,
        },
      }
    );

  employees.value =
    extractList<Employee>(
      response
    );
}

/* =========================================================
   LOAD POSITIONS
========================================================= */

async function loadPositions() {
  const response =
    await api.get(
      "/positions",
      {
        params: {
          per_page: 100,
        },
      }
    );

  positions.value =
    extractList<Position>(
      response
    );
}

/* =========================================================
   LOAD AREAS
========================================================= */

async function loadAreas() {
  const response =
    await api.get(
      "/organization/areas"
    );

  areas.value =
    extractList<Area>(
      response
    );
}

/* =========================================================
   LOAD BRANCHES
========================================================= */

async function loadBranches() {
  const response =
    await api.get(
      "/organization/branches"
    );

  branches.value =
    extractList<Branch>(
      response
    );
}

/* =========================================================
   LOAD CURRENT PLACEMENT
========================================================= */

async function loadCurrentPlacement(
  employeeId: number | null
) {
  currentPlacement.value = null;

  if (!employeeId) {
    return;
  }

  try {
    const response =
      await api.get(
        "/employee-placement-histories",
        {
          params: {
            employee_id:
              employeeId,

            status: "active",
          },
        }
      );

    const data =
      response?.data?.data;

    if (
      Array.isArray(data) &&
      data.length > 0
    ) {
      currentPlacement.value =
        data[0];

      return;
    }

    currentPlacement.value = null;
  } catch (error) {
    console.error(
      "Gagal mengambil penempatan aktif:",
      error
    );

    currentPlacement.value = null;
  }
}

/* =========================================================
   LOAD EDIT PLACEMENT
========================================================= */

async function loadPlacement() {
  if (!route.params.id) {
    return;
  }

  const response =
    await api.get(
      `/employee-placement-histories/${route.params.id}`
    );

  const data =
    response?.data?.data;

  if (!data) {
    return;
  }

  form.value = {
    employee_id:
      data.employee_id
        ? Number(
            data.employee_id
          )
        : null,

    position_id:
      data.position_id
        ? Number(
            data.position_id
          )
        : null,

    area_id:
      data.area_id
        ? Number(
            data.area_id
          )
        : null,

    branch_id:
      data.branch_id
        ? Number(
            data.branch_id
          )
        : null,

    start_date:
      data.start_date
        ? String(
            data.start_date
          ).slice(0, 10)
        : "",

    end_date:
      data.end_date
        ? String(
            data.end_date
          ).slice(0, 10)
        : null,

    notes:
      data.notes ?? "",
  };
}

/* =========================================================
   EMPLOYEE CHANGE
========================================================= */

async function handleEmployeeChange(
  value?: number | string | null
) {
  const employeeId =
    value !== undefined
      ? Number(value)
      : form.value.employee_id;

  if (
    !employeeId ||
    Number.isNaN(employeeId)
  ) {
    currentPlacement.value =
      null;

    return;
  }

  await loadCurrentPlacement(
    employeeId
  );
}

/* =========================================================
   AREA CHANGE
========================================================= */

function handleAreaChange() {
  if (!form.value.area_id) {
    form.value.branch_id =
      null;

    return;
  }

  const branchExists =
    filteredBranches.value.some(
      (branch) =>
        Number(branch.id) ===
        Number(
          form.value.branch_id
        )
    );

  if (!branchExists) {
    form.value.branch_id =
      null;
  }
}

/* =========================================================
   INITIAL LOAD
========================================================= */

async function loadData() {
  loading.value = true;
  errorMessage.value = "";

  try {
    /*
     * Master data tidak boleh membuat
     * satu request gagal memblokir semuanya.
     */
    const results =
      await Promise.allSettled([
        loadEmployees(),
        loadPositions(),
        loadAreas(),
        loadBranches(),
      ]);

    const rejected =
      results.filter(
        (result) =>
          result.status ===
          "rejected"
      );

    if (rejected.length > 0) {
      console.error(
        "Ada master data yang gagal dimuat:",
        rejected
      );

      throw new Error(
        "Sebagian master data tidak berhasil dimuat."
      );
    }

    /*
     * Kalau edit, ambil placement
     * yang sedang diedit.
     */
    if (isEdit.value) {
      await loadPlacement();

      /*
       * Setelah placement diketahui,
       * tampilkan penempatan aktif
       * karyawan tersebut.
       */
      await loadCurrentPlacement(
        form.value.employee_id
      );
    }
  } catch (error: any) {
    console.error(
      "Gagal memuat form penempatan:",
      error
    );

    console.error(
      "Status:",
      error?.response?.status
    );

    console.error(
      "Response:",
      error?.response?.data
    );

    errorMessage.value =
      error?.response?.data?.message ??
      error?.message ??
      "Gagal memuat data formulir penempatan karyawan.";
  } finally {
    loading.value = false;
  }
}

/* =========================================================
   BACK
========================================================= */

function goBack() {
  router.push(
    "/hr/placements"
  );
}

/* =========================================================
   SUBMIT
========================================================= */

async function handleSubmit() {
  errorMessage.value = "";

  if (!form.value.employee_id) {
    errorMessage.value =
      "Silakan pilih karyawan.";

    return;
  }

  if (!form.value.position_id) {
    errorMessage.value =
      "Silakan pilih jabatan tujuan.";

    return;
  }

  if (!form.value.start_date) {
    errorMessage.value =
      "Tanggal mulai wajib diisi.";

    return;
  }

  if (saving.value) {
    return;
  }

  saving.value = true;

  const payload = {
    employee_id:
      Number(
        form.value.employee_id
      ),

    position_id:
      Number(
        form.value.position_id
      ),

    area_id:
      form.value.area_id
        ? Number(
            form.value.area_id
          )
        : null,

    branch_id:
      form.value.branch_id
        ? Number(
            form.value.branch_id
          )
        : null,

    start_date:
      form.value.start_date,

    end_date:
      form.value.end_date
        || null,

    notes:
      form.value.notes
        ?.trim()
        || null,
  };

  try {
    if (
      isEdit.value &&
      route.params.id
    ) {
      await api.put(
        `/employee-placement-histories/${route.params.id}`,
        payload
      );
    } else {
      await api.post(
        "/employee-placement-histories",
        payload
      );
    }

    router.push(
      "/hr/placements"
    );
  } catch (error: any) {
    console.error(
      "Gagal menyimpan penempatan:",
      error
    );

    console.error(
      "Status:",
      error?.response?.status
    );

    console.error(
      "Response:",
      error?.response?.data
    );

    if (
      error?.response?.status ===
      422
    ) {
      const errors =
        error?.response?.data
          ?.errors;

      if (errors) {
        const firstError =
          Object.values(
            errors
          )[0];

        if (
          Array.isArray(
            firstError
          )
        ) {
          errorMessage.value =
            String(
              firstError[0]
            );
        } else {
          errorMessage.value =
            "Data yang dimasukkan tidak valid.";
        }
      } else {
        errorMessage.value =
          error?.response?.data
            ?.message ??
          "Data yang dimasukkan tidak valid.";
      }
    } else if (
      error?.response?.status ===
      403
    ) {
      errorMessage.value =
        error?.response?.data
          ?.message ??
        "Anda tidak memiliki izin untuk mengubah penempatan.";
    } else {
      errorMessage.value =
        error?.response?.data
          ?.message ??
        "Gagal menyimpan data penempatan karyawan.";
    }
  } finally {
    saving.value = false;
  }
}

/* =========================================================
   MOUNT
========================================================= */

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="space-y-6">

    <!-- ===================================================
         HEADER
    ==================================================== -->

    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >

      <div>

        <div class="flex items-center gap-2">

          <MapPin
            :size="24"
            class="text-slate-600"
          />

          <h1
            class="text-2xl font-bold text-slate-800"
          >
            {{
              isEdit
                ? "Edit Penempatan Karyawan"
                : "Tambah Penempatan Karyawan"
            }}
          </h1>

        </div>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          {{
            isEdit
              ? "Perbarui jabatan dan penempatan karyawan."
              : "Atur jabatan dan penempatan baru karyawan."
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

    <!-- ===================================================
         ERROR
    ==================================================== -->

    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- ===================================================
         LOADING
    ==================================================== -->

    <div
      v-if="loading"
      class="rounded-xl border border-slate-200 bg-white p-10 text-center"
    >

      <RefreshCw
        :size="26"
        class="mx-auto animate-spin text-slate-500"
      />

      <p
        class="mt-3 text-sm text-slate-500"
      >
        Memuat data formulir penempatan...
      </p>

    </div>

    <!-- ===================================================
         FORM
    ==================================================== -->

    <form
      v-else
      @submit.prevent="handleSubmit"
      class="space-y-6"
    >

      <!-- =================================================
           PILIH KARYAWAN
      ================================================== -->

      <section
        class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >

        <div
          class="mb-5 border-b border-slate-100 pb-4"
        >

          <h2
            class="text-base font-semibold text-slate-800"
          >
            Karyawan
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Pilih karyawan yang akan ditempatkan atau dipindahkan.
          </p>

        </div>

        <BaseSelect
          v-model="form.employee_id"
          label="Karyawan"
          placeholder="Pilih karyawan"
          :options="employeeOptions"
          required
          @update:model-value="handleEmployeeChange"
        />

      </section>

      <!-- =================================================
           DETAIL PENEMPATAN SAAT INI
      ================================================== -->

      <section
        class="rounded-xl border border-slate-200 bg-slate-50 p-6"
      >

        <div
          class="mb-5 border-b border-slate-200 pb-4"
        >

          <h2
            class="text-base font-semibold text-slate-800"
          >
            Detail Penempatan Saat Ini
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Informasi jabatan dan lokasi penempatan aktif karyawan.
          </p>

        </div>

        <div
          v-if="currentPlacement"
          class="grid grid-cols-1 gap-4 md:grid-cols-3"
        >

          <!-- JABATAN SAAT INI -->
          <div>

            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Jabatan Saat Ini
            </label>

            <div
              class="flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600"
            >
              {{
                currentPlacement.position?.name
                  ??
                currentPlacement.employee?.position?.name
                  ??
                "-"
              }}
            </div>

          </div>

          <!-- AREA SAAT INI -->
          <div>

            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Area Saat Ini
            </label>

            <div
              class="flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600"
            >
              {{
                currentPlacement.area?.name
                  ??
                currentPlacement.employee?.area?.name
                  ??
                "-"
              }}
            </div>

          </div>

          <!-- CABANG SAAT INI -->
          <div>

            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Cabang Saat Ini
            </label>

            <div
              class="flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600"
            >
              {{
                currentPlacement.branch?.name
                  ??
                currentPlacement.employee?.branch?.name
                  ??
                "-"
              }}
            </div>

          </div>

        </div>

        <div
          v-else
          class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700"
        >
          Karyawan ini belum memiliki penempatan aktif.
        </div>

      </section>

      <!-- =================================================
           DIPINDAHKAN KE
      ================================================== -->

      <section
        class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >

        <div
          class="mb-5 border-b border-slate-100 pb-4"
        >

          <h2
            class="text-base font-semibold text-slate-800"
          >
            Dipindahkan Ke
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Tentukan jabatan, area, dan cabang tujuan.
          </p>

        </div>

        <div
          class="grid grid-cols-1 gap-5 md:grid-cols-3"
        >

          <!-- JABATAN TUJUAN -->
          <BaseSelect
            v-model="form.position_id"
            label="Jabatan Tujuan"
            placeholder="Pilih jabatan"
            :options="positionOptions"
            required
          />

          <!-- AREA TUJUAN -->
          <BaseSelect
            v-model="form.area_id"
            label="Area Tujuan"
            placeholder="Pilih area"
            :options="areaOptions"
            @update:model-value="handleAreaChange"
          />

          <!-- CABANG TUJUAN -->
          <BaseSelect
            v-model="form.branch_id"
            label="Cabang Tujuan"
            placeholder="Pilih cabang"
            :options="branchOptions"
          />

        </div>

      </section>

      <!-- =================================================
           PERIODE
      ================================================== -->

      <section
        class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >

        <div
          class="mb-5 border-b border-slate-100 pb-4"
        >

          <h2
            class="text-base font-semibold text-slate-800"
          >
            Periode Penempatan
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Tentukan kapan penempatan baru mulai berlaku.
          </p>

        </div>

        <div
          class="grid grid-cols-1 gap-5 md:grid-cols-2"
        >

          <!-- TANGGAL MULAI -->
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
              v-model="form.start_date"
              type="date"
              required
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
            />

          </div>

          <!-- TANGGAL SELESAI -->
          <div>

            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Tanggal Selesai
            </label>

            <input
              v-model="form.end_date"
              type="date"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
            />

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Kosongkan jika penempatan masih aktif.
            </p>

          </div>

        </div>

      </section>

      <!-- =================================================
           CATATAN
      ================================================== -->

      <section
        class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >

        <div
          class="mb-5 border-b border-slate-100 pb-4"
        >

          <h2
            class="text-base font-semibold text-slate-800"
          >
            Catatan
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Tambahkan keterangan terkait perubahan penempatan.
          </p>

        </div>

        <textarea
          v-model="form.notes"
          rows="4"
          placeholder="Contoh: Mutasi dari Admin Cabang Griya Bagasasi ke Admin Assistant Area Cikarang."
          class="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
        />

      </section>

      <!-- =================================================
           FOOTER
      ================================================== -->

      <div
        class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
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
          <Save
            v-if="!saving"
            :size="16"
          />

          {{
            isEdit
              ? "Simpan Perubahan"
              : "Simpan Penempatan"
          }}
        </BaseButton>

      </div>

    </form>

  </div>
</template>
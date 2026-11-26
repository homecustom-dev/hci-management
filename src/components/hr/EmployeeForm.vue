<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ArrowLeft,
  Save,
  RefreshCw,
  UserRound,
  BriefcaseBusiness,
} from "lucide-vue-next";

import api from "@/services/api";

type Option = {
  id: number;
  name: string;
  area_id?: number;
};

const route = useRoute();
const router = useRouter();

const employeeId = computed(() => {
  const id = Number(route.params.id);

  return Number.isFinite(id) && id > 0 ? id : null;
});

const isEdit = computed(() => employeeId.value !== null);

const loading = ref(false);
const saving = ref(false);
const error = ref("");
const validationErrors = ref<Record<string, string[]>>({});

const positions = ref<Option[]>([]);
const areas = ref<Option[]>([]);
const branches = ref<Option[]>([]);

const form = reactive({
  employee_number: "",
  name: "",
  email: "",
  phone: "",
  identity_number: "",
  gender: "",
  birth_place: "",
  birth_date: "",
  address: "",

  position_id: "",
  area_id: "",
  branch_id: "",

  join_date: "",
  end_date: "",
  employment_status: "training",
  notes: "",
});

const statusOptions = [
  { value: "training", label: "Training" },
  { value: "probation", label: "Probation" },
  { value: "active", label: "Aktif" },
  { value: "resigned", label: "Resign" },
  { value: "terminated", label: "Diberhentikan" },
];

const filteredBranches = computed(() => {
  if (!form.area_id) {
    return branches.value;
  }

  return branches.value.filter(
    (branch) => String(branch.area_id) === form.area_id
  );
});

function extractList(response: any): Option[] {
  const data = response?.data?.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
}

function dateValue(value: any): string {
  if (!value) {
    return "";
  }

  return String(value).substring(0, 10);
}

function fieldError(field: string): string {
  return validationErrors.value[field]?.[0] ?? "";
}

function clearFieldError(field: string) {
  delete validationErrors.value[field];
}

function resetForm() {
  Object.assign(form, {
    employee_number: "",
    name: "",
    email: "",
    phone: "",
    identity_number: "",
    gender: "",
    birth_place: "",
    birth_date: "",
    address: "",

    position_id: "",
    area_id: "",
    branch_id: "",

    join_date: "",
    end_date: "",
    employment_status: "training",
    notes: "",
  });

  validationErrors.value = {};
  error.value = "";
}

async function loadMasterData() {
  const [
    positionResponse,
    areaResponse,
    branchResponse,
  ] = await Promise.all([
    api.get("/positions"),
    api.get("/organization/areas"),
    api.get("/organization/branches"),
  ]);

  positions.value = extractList(positionResponse);
  areas.value = extractList(areaResponse);
  branches.value = extractList(branchResponse);
}

async function loadEmployee() {
  if (!employeeId.value) {
    return;
  }

  const response = await api.get(`/employees/${employeeId.value}`);

  const employee = response.data.data;

  Object.assign(form, {
    employee_number: employee.employee_number ?? "",
    name: employee.name ?? "",
    email: employee.email ?? "",
    phone: employee.phone ?? "",
    identity_number: employee.identity_number ?? "",
    gender: employee.gender ?? "",
    birth_place: employee.birth_place ?? "",
    birth_date: dateValue(employee.birth_date),
    address: employee.address ?? "",

    position_id: employee.position_id
      ? String(employee.position_id)
      : "",

    area_id: employee.area_id
      ? String(employee.area_id)
      : "",

    branch_id: employee.branch_id
      ? String(employee.branch_id)
      : "",

    join_date: dateValue(employee.join_date),
    end_date: dateValue(employee.end_date),

    employment_status:
      employee.employment_status ?? "training",

    notes: employee.notes ?? "",
  });
}

async function initializeForm() {
  loading.value = true;
  error.value = "";

  try {
    resetForm();

    await loadMasterData();

    if (isEdit.value) {
      await loadEmployee();
    }
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data formulir karyawan.";
  } finally {
    loading.value = false;
  }
}

function onAreaChange() {
  form.branch_id = "";

  clearFieldError("area_id");
  clearFieldError("branch_id");
}

function validateBeforeSubmit(): boolean {
  error.value = "";

  if (!form.employee_number.trim()) {
    error.value = "Nomor karyawan wajib diisi.";
    return false;
  }

  if (!form.name.trim()) {
    error.value = "Nama lengkap wajib diisi.";
    return false;
  }

  if (!form.employment_status) {
    error.value = "Status kepegawaian wajib dipilih.";
    return false;
  }

  return true;
}

async function submitForm() {
  if (!validateBeforeSubmit()) {
    return;
  }

  saving.value = true;
  error.value = "";
  validationErrors.value = {};

  const payload: Record<string, any> = {
    employee_number: form.employee_number.trim(),
    name: form.name.trim(),

    email: form.email.trim() || null,
    phone: form.phone.trim() || null,

    identity_number:
      form.identity_number.trim() || null,

    gender:
      form.gender || null,

    birth_place:
      form.birth_place.trim() || null,

    birth_date:
      form.birth_date || null,

    address:
      form.address.trim() || null,

    /*
     * Data jabatan dan penempatan awal.
     * EmployeeController akan menyinkronkan data ini
     * dengan employee_placement_histories.
     */
    position_id:
      form.position_id
        ? Number(form.position_id)
        : null,

    area_id:
      form.area_id
        ? Number(form.area_id)
        : null,

    branch_id:
      form.branch_id
        ? Number(form.branch_id)
        : null,

    join_date:
      form.join_date || null,

    end_date:
      form.end_date || null,

    employment_status:
      form.employment_status,

    notes:
      form.notes.trim() || null,
  };

  try {
    if (isEdit.value) {
      await api.put(
        `/employees/${employeeId.value}`,
        payload
      );
    } else {
      await api.post(
        "/employees",
        payload
      );
    }

    router.push("/hr/employees");
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value =
        err.response?.data?.errors ?? {};

      error.value =
        err.response?.data?.message ??
        "Periksa kembali data yang kamu masukkan.";
    } else if (err.response?.status === 401) {
      error.value =
        "Sesi login belum tersedia atau sudah berakhir.";
    } else if (err.response?.status === 403) {
      error.value =
        "Kamu tidak memiliki izin untuk tindakan ini.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal menyimpan data karyawan.";
    }
  } finally {
    saving.value = false;
  }
}

onMounted(initializeForm);
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-6">

    <!-- HEADER -->
    <div>
      <button
        type="button"
        @click="router.push('/hr/employees')"
        class="mb-4 flex items-center gap-2 text-sm text-slate-500 transition hover:text-blue-600"
      >
        <ArrowLeft :size="17" />
        Kembali ke Data Karyawan
      </button>

      <h1 class="text-2xl font-bold text-slate-800">
        {{ isEdit ? "Edit Karyawan" : "Tambah Karyawan" }}
      </h1>

      <p class="mt-1 text-sm text-slate-500">
        Lengkapi informasi personalia karyawan
        Home Custom Indonesia.
      </p>
    </div>

    <!-- LOADING -->
    <div
      v-if="loading"
      class="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500 shadow-sm"
    >
      <RefreshCw
        :size="20"
        class="animate-spin"
      />

      Memuat formulir...
    </div>

    <!-- FORM -->
    <template v-else>

      <!-- ERROR -->
      <div
        v-if="error"
        class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
      >
        {{ error }}
      </div>

      <form
        @submit.prevent="submitForm"
        class="space-y-6"
      >

        <!-- ========================= -->
        <!-- INFORMASI PRIBADI -->
        <!-- ========================= -->

        <section
          class="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >

          <div
            class="flex items-center gap-3 border-b border-slate-100 pb-4"
          >
            <div
              class="rounded-lg bg-blue-50 p-2.5 text-blue-600"
            >
              <UserRound :size="20" />
            </div>

            <div>
              <h2 class="font-semibold text-slate-800">
                Informasi Pribadi
              </h2>

              <p class="text-xs text-slate-500">
                Identitas dan informasi dasar karyawan.
              </p>
            </div>
          </div>

          <div
            class="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >

            <!-- NOMOR KARYAWAN -->
            <div>
              <label class="form-label">
                Nomor Karyawan *
              </label>

              <input
                v-model="form.employee_number"
                required
                maxlength="30"
                class="form-input"
                placeholder="Contoh: HCI-0001"
                @input="clearFieldError('employee_number')"
              />

              <p
                v-if="fieldError('employee_number')"
                class="field-error"
              >
                {{ fieldError("employee_number") }}
              </p>
            </div>

            <!-- NAMA -->
            <div>
              <label class="form-label">
                Nama Lengkap *
              </label>

              <input
                v-model="form.name"
                required
                maxlength="150"
                class="form-input"
                placeholder="Nama lengkap karyawan"
                @input="clearFieldError('name')"
              />

              <p
                v-if="fieldError('name')"
                class="field-error"
              >
                {{ fieldError("name") }}
              </p>
            </div>

            <!-- EMAIL -->
            <div>
              <label class="form-label">
                Email
              </label>

              <input
                v-model="form.email"
                type="email"
                class="form-input"
                placeholder="email@example.com"
                @input="clearFieldError('email')"
              />

              <p
                v-if="fieldError('email')"
                class="field-error"
              >
                {{ fieldError("email") }}
              </p>
            </div>

            <!-- PHONE -->
            <div>
              <label class="form-label">
                Nomor HP
              </label>

              <input
                v-model="form.phone"
                maxlength="25"
                class="form-input"
                placeholder="08xxxxxxxxxx"
                @input="clearFieldError('phone')"
              />

              <p
                v-if="fieldError('phone')"
                class="field-error"
              >
                {{ fieldError("phone") }}
              </p>
            </div>

            <!-- NIK -->
            <div>
              <label class="form-label">
                NIK
              </label>

              <input
                v-model="form.identity_number"
                maxlength="30"
                class="form-input"
                placeholder="Nomor induk kependudukan"
                @input="clearFieldError('identity_number')"
              />

              <p
                v-if="fieldError('identity_number')"
                class="field-error"
              >
                {{ fieldError("identity_number") }}
              </p>
            </div>

            <!-- GENDER -->
            <div>
              <label class="form-label">
                Jenis Kelamin
              </label>

              <select
                v-model="form.gender"
                class="form-input"
              >
                <option value="">
                  Pilih jenis kelamin
                </option>

                <option value="male">
                  Laki-laki
                </option>

                <option value="female">
                  Perempuan
                </option>
              </select>
            </div>

            <!-- TEMPAT LAHIR -->
            <div>
              <label class="form-label">
                Tempat Lahir
              </label>

              <input
                v-model="form.birth_place"
                class="form-input"
                placeholder="Tempat lahir"
              />
            </div>

            <!-- TANGGAL LAHIR -->
            <div>
              <label class="form-label">
                Tanggal Lahir
              </label>

              <input
                v-model="form.birth_date"
                type="date"
                class="form-input"
              />
            </div>

            <!-- ALAMAT -->
            <div class="sm:col-span-2">
              <label class="form-label">
                Alamat
              </label>

              <textarea
                v-model="form.address"
                rows="3"
                class="form-input"
                placeholder="Alamat lengkap karyawan"
              ></textarea>
            </div>

          </div>
        </section>

        <!-- ========================= -->
        <!-- INFORMASI PEKERJAAN -->
        <!-- ========================= -->

        <section
          class="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >

          <div
            class="flex items-center gap-3 border-b border-slate-100 pb-4"
          >
            <div
              class="rounded-lg bg-violet-50 p-2.5 text-violet-600"
            >
              <BriefcaseBusiness :size="20" />
            </div>

            <div>
              <h2 class="font-semibold text-slate-800">
                Informasi Pekerjaan
              </h2>

              <p class="text-xs text-slate-500">
                Jabatan, area, cabang, dan status karyawan.
              </p>
            </div>
          </div>

          <div
            class="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >

            <!-- JABATAN -->
            <div>
              <label class="form-label">
                Jabatan
              </label>

              <select
                v-model="form.position_id"
                class="form-input"
                @change="clearFieldError('position_id')"
              >
                <option value="">
                  Pilih jabatan
                </option>

                <option
                  v-for="item in positions"
                  :key="item.id"
                  :value="String(item.id)"
                >
                  {{ item.name }}
                </option>
              </select>

              <p
                v-if="fieldError('position_id')"
                class="field-error"
              >
                {{ fieldError("position_id") }}
              </p>

              <p class="mt-2 text-xs text-slate-400">
                Gaji dan tunjangan akan mengikuti
                struktur gaji dari jabatan yang dipilih.
              </p>
            </div>

            <!-- AREA -->
            <div>
              <label class="form-label">
                Area
              </label>

              <select
                v-model="form.area_id"
                class="form-input"
                @change="onAreaChange"
              >
                <option value="">
                  Pilih area
                </option>

                <option
                  v-for="item in areas"
                  :key="item.id"
                  :value="String(item.id)"
                >
                  {{ item.name }}
                </option>
              </select>

              <p
                v-if="fieldError('area_id')"
                class="field-error"
              >
                {{ fieldError("area_id") }}
              </p>
            </div>

            <!-- CABANG -->
            <div>
              <label class="form-label">
                Cabang
              </label>

              <select
                v-model="form.branch_id"
                class="form-input"
                :disabled="!form.area_id"
                @change="clearFieldError('branch_id')"
              >
                <option value="">
                  Pilih cabang
                </option>

                <option
                  v-for="item in filteredBranches"
                  :key="item.id"
                  :value="String(item.id)"
                >
                  {{ item.name }}
                </option>
              </select>

              <p
                v-if="fieldError('branch_id')"
                class="field-error"
              >
                {{ fieldError("branch_id") }}
              </p>
            </div>

            <!-- STATUS -->
            <div>
              <label class="form-label">
                Status Kepegawaian *
              </label>

              <select
                v-model="form.employment_status"
                required
                class="form-input"
                @change="clearFieldError('employment_status')"
              >
                <option
                  v-for="item in statusOptions"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.label }}
                </option>
              </select>

              <p
                v-if="fieldError('employment_status')"
                class="field-error"
              >
                {{ fieldError("employment_status") }}
              </p>
            </div>

            <!-- TANGGAL MASUK -->
            <div>
              <label class="form-label">
                Tanggal Masuk
              </label>

              <input
                v-model="form.join_date"
                type="date"
                class="form-input"
                @change="clearFieldError('join_date')"
              />

              <p
                v-if="fieldError('join_date')"
                class="field-error"
              >
                {{ fieldError("join_date") }}
              </p>
            </div>

            <!-- TANGGAL AKHIR -->
            <div>
              <label class="form-label">
                Tanggal Akhir Kerja
              </label>

              <input
                v-model="form.end_date"
                type="date"
                class="form-input"
                @change="clearFieldError('end_date')"
              />

              <p
                v-if="fieldError('end_date')"
                class="field-error"
              >
                {{ fieldError("end_date") }}
              </p>
            </div>

            <!-- CATATAN -->
            <div class="sm:col-span-2">
              <label class="form-label">
                Catatan HR
              </label>

              <textarea
                v-model="form.notes"
                rows="3"
                class="form-input"
                placeholder="Catatan tambahan..."
              ></textarea>

              <p
                v-if="fieldError('notes')"
                class="field-error"
              >
                {{ fieldError("notes") }}
              </p>
            </div>

          </div>
        </section>

        <!-- ========================= -->
        <!-- ACTION -->
        <!-- ========================= -->

        <div
          class="flex flex-col-reverse justify-end gap-3 sm:flex-row"
        >

          <button
            type="button"
            @click="router.push('/hr/employees')"
            class="h-11 rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Batal
          </button>

          <button
            type="submit"
            :disabled="saving"
            class="flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-800 px-5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >

            <RefreshCw
              v-if="saving"
              :size="17"
              class="animate-spin"
            />

            <Save
              v-else
              :size="17"
            />

            {{
              saving
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan Perubahan"
                  : "Simpan Karyawan"
            }}

          </button>

        </div>

      </form>
    </template>
  </div>
</template>

<style scoped>
.form-label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}

.form-input {
  width: 100%;
  min-height: 42px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: white;
  padding: 9px 12px;
  font-size: 13px;
  color: #334155;
  outline: none;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}

.form-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgb(59 130 246 / 10%);
}

.form-input:disabled {
  cursor: not-allowed;
  background: #f8fafc;
  color: #94a3b8;
}

.field-error {
  margin-top: 5px;
  font-size: 12px;
  color: #dc2626;
}
</style>
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch, computed } from "vue";
import {
  Search, Plus, RefreshCw, Pencil, Power, KeyRound,
  Users, X, ChevronLeft, ChevronRight, UserRound,
} from "lucide-vue-next";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type Role = { id: number; name: string };

type Employee = {
  id: number;
  employee_number: string;
  name: string;
  email: string | null;
  position?: { id: number; name: string } | null;
  area?: { id: number; name: string } | null;
  branch?: { id: number; name: string } | null;
};

type User = {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  roles?: Role[];
  employee?: Employee | null;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const users = ref<User[]>([]);
const roles = ref<Role[]>([]);
const employees = ref<Employee[]>([]);

const search = ref("");
const status = ref<string | number | null>("");
const roleFilter = ref<string | number | null>("");

const loading = ref(false);
const saving = ref(false);
const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const passwordModalOpen = ref(false);
const editMode = ref(false);

const selectedUser = ref<User | null>(null);
const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const validationErrors = ref<Record<string, string[]>>({});

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const roleOptions = computed(() => [
  { value: "", label: "Semua Role" },
  ...roles.value.map(role => ({
    value: role.name,
    label: role.name,
  })),
]);

const employeeOptions = computed(() =>
  employees.value.map(employee => ({
    value: employee.id,
    label: `${employee.employee_number} - ${employee.name}`,
  }))
);

const form = ref({
  employee_id: null as number | null,
  email: "",
  password: "",
  password_confirmation: "",
  role: "",
is_active: "true",
});

const passwordForm = ref({
  password: "",
  password_confirmation: "",
});

const selectedEmployee = computed(() => {
  return (
    employees.value.find(
      employee => Number(employee.id) === Number(form.value.employee_id)
    ) || null
  );
});

const activeCount = computed(() =>
  users.value.filter(user => user.is_active).length
);

const inactiveCount = computed(() =>
  users.value.filter(user => !user.is_active).length
);

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

function statusLabel(value: boolean) {
  return value ? "Aktif" : "Nonaktif";
}

function resetForm() {
  form.value = {
    employee_id: null,
    email: "",
    password: "",
    password_confirmation: "",
    role: "",
    is_active: "true",
  };

  validationErrors.value = {};
}

function openCreateModal() {
  editMode.value = false;
  selectedUser.value = null;
  resetForm();
  error.value = "";
  modalOpen.value = true;
}

function openEditModal(user: User) {
  editMode.value = true;
  selectedUser.value = user;

  form.value = {
    employee_id: user.employee?.id ?? null,
    email: user.email,
    password: "",
    password_confirmation: "",
    role: user.roles?.[0]?.name ?? "",
    is_active: String(user.is_active),
  };

  validationErrors.value = {};
  error.value = "";
  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;
  modalOpen.value = false;
  selectedUser.value = null;
  resetForm();
}

async function loadUsers(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/users", {
      params: {
        search: search.value || undefined,
        role: roleFilter.value || undefined,
        status: status.value || undefined,
        page,
        per_page: 10,
      },
    });

    const result = response.data;
    users.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (err: any) {
    users.value = [];
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data pengguna.";
  } finally {
    loading.value = false;
  }
}

async function loadRoles() {
  try {
    const response = await api.get("/roles");
    const result = response.data.data;
    roles.value = Array.isArray(result)
      ? result
      : result?.data ?? [];
  } catch (err) {
    console.error("Gagal mengambil role:", err);
  }
}

async function loadEmployees() {
  try {
    const response = await api.get(
      "/users/employees-without-user"
    );

    employees.value = response.data.data ?? [];

    console.log("Data karyawan:", employees.value);
  } catch (err: any) {
    console.error(
      "Gagal mengambil karyawan:",
      err.response?.data ?? err
    );

    employees.value = [];
  }
}

async function saveUser() {
  saving.value = true;
  error.value = "";
  success.value = "";
  validationErrors.value = {};

  try {
    let payload: Record<string, any>;

    if (editMode.value && selectedUser.value) {
      payload = {
        email: form.value.email,
        role: form.value.role,
        is_active: form.value.is_active === "true",
      };

      await api.put(
        `/users/${selectedUser.value.id}`,
        payload
      );

      success.value = "Data pengguna berhasil diperbarui.";
    } else {
      if (!form.value.employee_id) {
        error.value = "Pilih karyawan terlebih dahulu.";
        saving.value = false;
        return;
      }

      if (
        form.value.password !==
        form.value.password_confirmation
      ) {
        error.value = "Konfirmasi password tidak sama.";
        saving.value = false;
        return;
      }

      payload = {
        employee_id: form.value.employee_id,
        email: form.value.email,
        password: form.value.password,
        role: form.value.role,
        is_active: form.value.is_active === "true",
      };

      await api.post("/users", payload);
      success.value = "Akun pengguna berhasil dibuat.";
    }

    modalOpen.value = false;
    resetForm();

    await Promise.all([
      loadUsers(editMode.value ? pagination.value.current_page : 1),
      loadEmployees(),
    ]);
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors ?? {};
      error.value =
        err.response.data.message ??
        "Periksa kembali data yang dimasukkan.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal menyimpan pengguna.";
    }
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(user: User) {
  const action = user.is_active ? "menonaktifkan" : "mengaktifkan";

  if (!window.confirm(`Yakin ingin ${action} akun "${user.name}"?`)) {
    return;
  }

  error.value = "";
  success.value = "";

  try {
    await api.put(`/users/${user.id}`, {
      is_active: !user.is_active,
    });

    success.value = "Status pengguna berhasil diperbarui.";
    await loadUsers(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal memperbarui status pengguna.";
  }
}

function openPasswordModal(user: User) {
  selectedUser.value = user;
  passwordForm.value = {
    password: "",
    password_confirmation: "",
  };
  passwordModalOpen.value = true;
}

async function resetPassword() {
  if (!selectedUser.value) return;

  saving.value = true;
  error.value = "";

  try {
    await api.put(
      `/users/${selectedUser.value.id}/reset-password`,
      {
        password: passwordForm.value.password,
        password_confirmation:
          passwordForm.value.password_confirmation,
      }
    );

    success.value = "Password berhasil diperbarui.";
    passwordModalOpen.value = false;
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors ?? {};
      error.value =
        err.response.data.message ??
        "Periksa kembali password yang dimasukkan.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal memperbarui password.";
    }
  } finally {
    saving.value = false;
  }
}

function changePage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page ||
    loading.value
  ) return;

  loadUsers(page);
}

let searchTimeout: ReturnType<typeof setTimeout> | undefined;

watch([search, status, roleFilter], () => {
  if (searchTimeout) clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    loadUsers(1);
  }, 400);
});

onMounted(async () => {
  await Promise.all([
    loadUsers(),
    loadRoles(),
    loadEmployees(),
  ]);
});

onBeforeUnmount(() => {
  if (searchTimeout) clearTimeout(searchTimeout);
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-2">
          <Users :size="24" class="text-slate-600" />
          <h1 class="text-2xl font-bold text-slate-800">
            User Management
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola akun pengguna dan hak akses sistem Home Custom Indonesia.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Pengguna
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Pengguna</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ pagination.total }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Pengguna Aktif</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ activeCount }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Pengguna Nonaktif</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ inactiveCount }}
        </p>
      </div>
    </div>

    <!-- NOTIFICATION -->
    <div
      v-if="error"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >
      {{ error }}
      <button type="button" @click="error = ''" class="ml-2 underline">
        Tutup
      </button>
    </div>

    <div
      v-if="success"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >
      {{ success }}
      <button type="button" @click="success = ''" class="ml-2 underline">
        Tutup
      </button>
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_200px_200px_auto]">
        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            v-model="search"
            type="text"
            placeholder="Cari nama, email, atau nomor karyawan..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="roleFilter"
          :options="roleOptions"
          placeholder="Semua Role"
        />

        <BaseSelect
          v-model="status"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <button
          type="button"
          @click="loadUsers(1)"
          :disabled="loading"
          class="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw :size="16" :class="loading ? 'animate-spin' : ''" />
          Refresh
        </button>
      </div>
    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[950px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">No.</th>
              <th class="px-5 py-4">Karyawan</th>
              <th class="px-5 py-4">Email Login</th>
              <th class="px-5 py-4">Role</th>
              <th class="px-5 py-4">Area / Cabang</th>
              <th class="px-5 py-4">Status</th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="7" class="px-5 py-12 text-center text-slate-500">
                <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                Memuat data pengguna...
              </td>
            </tr>

            <tr v-else-if="users.length === 0">
              <td colspan="7" class="px-5 py-12 text-center text-slate-400">
                Belum ada data pengguna.
              </td>
            </tr>

            <tr
              v-for="(user, index) in users"
              v-else
              :key="user.id"
              class="hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-slate-500">
                {{ (pagination.current_page - 1) * 10 + index + 1 }}
              </td>

              <td class="px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ user.employee?.name || user.name }}
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  {{ user.employee?.employee_number || "Belum terhubung karyawan" }}
                </p>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ user.email }}
              </td>

              <td class="px-5 py-4">
                <span
                  v-for="role in user.roles || []"
                  :key="role.id"
                  class="mr-1 inline-flex rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600"
                >
                  {{ role.name }}
                </span>
                <span v-if="!user.roles?.length" class="text-slate-400">-</span>
              </td>

              <td class="px-5 py-4 text-slate-600">
                <p>{{ user.employee?.area?.name || "-" }}</p>
                <p class="mt-1 text-xs text-slate-400">
                  {{ user.employee?.branch?.name || "Tidak ada cabang" }}
                </p>
              </td>

              <td class="px-5 py-4">
                <span class="status-badge">
                  {{ statusLabel(user.is_active) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    @click="openEditModal(user)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Pencil :size="15" />
                  </button>

                  <button
                    type="button"
                    @click="openPasswordModal(user)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    title="Reset Password"
                  >
                    <KeyRound :size="15" />
                  </button>

                  <button
                    type="button"
                    @click="toggleStatus(user)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    :title="user.is_active ? 'Nonaktifkan' : 'Aktifkan'"
                  >
                    <Power :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-slate-500">
          Total {{ pagination.total }} pengguna
        </p>

        <div class="flex items-center gap-3">
          <button
            type="button"
            @click="changePage(pagination.current_page - 1)"
            :disabled="pagination.current_page <= 1 || loading"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft :size="17" />
          </button>

          <span class="text-xs text-slate-600">
            Halaman {{ pagination.current_page }} dari {{ pagination.last_page }}
          </span>

          <button
            type="button"
            @click="changePage(pagination.current_page + 1)"
            :disabled="pagination.current_page >= pagination.last_page || loading"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight :size="17" />
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL USER -->
    <div
      v-if="modalOpen"
      class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              {{ editMode ? "Edit Pengguna" : "Tambah Pengguna" }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Hubungkan akun dengan data karyawan.
            </p>
          </div>

          <button
            type="button"
            @click="closeModal"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <form @submit.prevent="saveUser">
          <div class="space-y-4 p-5">

            <div class="form-group">
              <label class="form-label">Karyawan *</label>

              <BaseSelect
                v-if="!editMode"
                v-model="form.employee_id"
                :options="employeeOptions"
                placeholder="Pilih karyawan"
              />

              <div
                v-else
                class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
              >
                <UserRound :size="18" class="text-slate-500" />
                <div>
                  <p class="text-sm font-medium text-slate-800">
                    {{ selectedUser?.employee?.name || selectedUser?.name }}
                  </p>
                  <p class="text-xs text-slate-500">
                    {{ selectedUser?.employee?.employee_number || "-" }}
                  </p>
                </div>
              </div>

              <p v-if="fieldError('employee_id')" class="form-error">
                {{ fieldError("employee_id") }}
              </p>

              <p
                v-if="!editMode && employees.length === 0"
                class="mt-1 text-xs text-slate-500"
              >
                Tidak ada karyawan yang belum memiliki akun.
              </p>
            </div>

            <!-- PENEMPATAN OTOMATIS -->
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="form-group">
                <label class="form-label">Area</label>
                <div class="form-control flex items-center bg-slate-50 text-slate-500">
                  {{ selectedEmployee?.area?.name || selectedUser?.employee?.area?.name || "-" }}
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Cabang</label>
                <div class="form-control flex items-center bg-slate-50 text-slate-500">
                  {{ selectedEmployee?.branch?.name || selectedUser?.employee?.branch?.name || "-" }}
                </div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Email Login *</label>
              <input
                v-model="form.email"
                type="email"
                placeholder="nama@email.com"
                class="form-control"
                required
              />
              <p v-if="fieldError('email')" class="form-error">
                {{ fieldError("email") }}
              </p>
            </div>

            <div v-if="!editMode" class="form-group">
              <label class="form-label">Password *</label>
              <input
                v-model="form.password"
                type="password"
                minlength="8"
                placeholder="Minimal 8 karakter"
                class="form-control"
                required
              />
              <p v-if="fieldError('password')" class="form-error">
                {{ fieldError("password") }}
              </p>
            </div>

            <div v-if="!editMode" class="form-group">
              <label class="form-label">Konfirmasi Password *</label>
              <input
                v-model="form.password_confirmation"
                type="password"
                placeholder="Ulangi password"
                class="form-control"
                required
              />
            </div>

            <div class="form-group">
              <label class="form-label">Role Pengguna *</label>
              <BaseSelect
                v-model="form.role"
                :options="roles.map(role => ({
                  value: role.name,
                  label: role.name
                }))"
                placeholder="Pilih Role"
              />
              <p v-if="fieldError('role')" class="form-error">
                {{ fieldError("role") }}
              </p>
            </div>

<div v-if="editMode" class="form-group">
  <label class="form-label">Status Akun</label>

  <BaseSelect
    v-model="form.is_active"
    :options="[
      { value: 'true', label: 'Aktif' },
      { value: 'false', label: 'Nonaktif' }
    ]"
    placeholder="Pilih status"
  />
</div>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              @click="closeModal"
              :disabled="saving"
              class="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving || (!editMode && employees.length === 0)"
              class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Pengguna" }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL RESET PASSWORD -->
    <div
      v-if="passwordModalOpen"
      class="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 p-4"
      @click.self="passwordModalOpen = false"
    >
      <div class="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              Reset Password
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              {{ selectedUser?.name }}
            </p>
          </div>

          <button
            type="button"
            @click="passwordModalOpen = false"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <form @submit.prevent="resetPassword">
          <div class="space-y-4 p-5">
            <div class="form-group">
              <label class="form-label">Password Baru *</label>
              <input
                v-model="passwordForm.password"
                type="password"
                minlength="8"
                class="form-control"
                required
              />
            </div>

            <div class="form-group">
              <label class="form-label">Konfirmasi Password *</label>
              <input
                v-model="passwordForm.password_confirmation"
                type="password"
                class="form-control"
                required
              />
            </div>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              @click="passwordModalOpen = false"
              class="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving"
              class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Password" }}
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>

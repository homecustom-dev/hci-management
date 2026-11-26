<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { Clock, Plus, Search, Pencil, Trash2, X } from "lucide-vue-next";
import api from "@/services/api";

interface Shift {
  id: number;
  code: string;
  name: string;
  start_time: string;
  end_time: string;
  late_tolerance: number;
  description?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const shifts = ref<Shift[]>([]);
const loading = ref(false);
const saving = ref(false);

const error = ref("");
const success = ref("");

const search = ref("");
const statusFilter = ref("all");

const modalOpen = ref(false);
const editMode = ref(false);
const selectedShift = ref<Shift | null>(null);

const validationErrors = ref<Record<string, string[]>>({});

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 10,
  total: 0,
});

const form = ref({
  code: "",
  name: "",
  start_time: "08:00",
  end_time: "17:00",
  late_tolerance: 15,
  description: "",
  is_active: true,
});

const pageInfo = computed(() => {
  if (pagination.value.total === 0) {
    return "Menampilkan 0 data";
  }

  const start =
    (pagination.value.current_page - 1) *
      pagination.value.per_page +
    1;

  const end = Math.min(
    start + pagination.value.per_page - 1,
    pagination.value.total
  );

  return `Menampilkan ${start}-${end} dari ${pagination.value.total} shift`;
});

async function loadShifts(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/hr/shifts", {
      params: {
        page,
        search: search.value || undefined,
        status:
          statusFilter.value !== "all"
            ? statusFilter.value
            : undefined,
      },
    });

    shifts.value = response.data.data ?? [];

    if (response.data.meta) {
      pagination.value = {
        current_page:
          response.data.meta.current_page ?? page,
        last_page:
          response.data.meta.last_page ?? 1,
        per_page:
          response.data.meta.per_page ?? 10,
        total:
          response.data.meta.total ?? 0,
      };
    } else if (response.data.current_page) {
      pagination.value = {
        current_page:
          response.data.current_page ?? page,
        last_page:
          response.data.last_page ?? 1,
        per_page:
          response.data.per_page ?? 10,
        total:
          response.data.total ?? 0,
      };
    }
  } catch (err: any) {
    console.error(err);

    error.value =
      err?.response?.data?.message ||
      "Gagal mengambil data shift.";
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  form.value = {
    code: "",
    name: "",
    start_time: "08:00",
    end_time: "17:00",
    late_tolerance: 15,
    description: "",
    is_active: true,
  };

  validationErrors.value = {};
}

function openCreateModal() {
  editMode.value = false;
  selectedShift.value = null;

  resetForm();

  error.value = "";
  success.value = "";

  modalOpen.value = true;
}

function openEditModal(shift: Shift) {
  editMode.value = true;
  selectedShift.value = shift;

  form.value = {
    code: shift.code,
    name: shift.name,
    start_time: shift.start_time?.substring(0, 5) ?? "08:00",
    end_time: shift.end_time?.substring(0, 5) ?? "17:00",
    late_tolerance: Number(shift.late_tolerance ?? 0),
    description: shift.description ?? "",
    is_active: Boolean(shift.is_active),
  };

  validationErrors.value = {};
  error.value = "";
  success.value = "";

  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;

  modalOpen.value = false;
  selectedShift.value = null;
  validationErrors.value = {};
}

async function saveShift() {
  saving.value = true;
  error.value = "";
  success.value = "";
  validationErrors.value = {};

  try {
    const payload = {
      code: form.value.code.trim(),
      name: form.value.name.trim(),
      start_time: form.value.start_time,
      end_time: form.value.end_time,
      late_tolerance: Number(form.value.late_tolerance),
      description:
        form.value.description.trim() || null,
      is_active: Boolean(form.value.is_active),
    };

    if (editMode.value && selectedShift.value) {
      await api.put(
        `/hr/shifts/${selectedShift.value.id}`,
        payload
      );

      success.value = "Shift berhasil diperbarui.";
    } else {
      await api.post("/hr/shifts", payload);

      success.value = "Shift berhasil ditambahkan.";
    }

    modalOpen.value = false;

    await loadShifts(
      editMode.value
        ? pagination.value.current_page
        : 1
    );
  } catch (err: any) {
    console.error(err);

    if (err?.response?.status === 422) {
      validationErrors.value =
        err.response.data.errors ?? {};

      error.value =
        err.response.data.message ||
        "Data yang dimasukkan tidak valid.";
    } else {
      error.value =
        err?.response?.data?.message ||
        "Gagal menyimpan shift.";
    }
  } finally {
    saving.value = false;
  }
}

async function deleteShift(shift: Shift) {
  const confirmed = window.confirm(
    `Yakin ingin menghapus shift "${shift.name}"?`
  );

  if (!confirmed) return;

  loading.value = true;
  error.value = "";
  success.value = "";

  try {
    await api.delete(`/hr/shifts/${shift.id}`);

    success.value = "Shift berhasil dihapus.";

    if (
      shifts.value.length === 1 &&
      pagination.value.current_page > 1
    ) {
      await loadShifts(
        pagination.value.current_page - 1
      );
    } else {
      await loadShifts(
        pagination.value.current_page
      );
    }
  } catch (err: any) {
    console.error(err);

    error.value =
      err?.response?.data?.message ||
      "Shift tidak dapat dihapus.";
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  loadShifts(1);
}

function clearSearch() {
  search.value = "";
  loadShifts(1);
}

function handleStatusChange() {
  loadShifts(1);
}

function goToPage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page
  ) {
    return;
  }

  loadShifts(page);
}

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

function formatTime(time: string) {
  if (!time) return "-";

  return time.substring(0, 5);
}

onMounted(() => {
  loadShifts();
});
</script>

<template>
  <div class="min-h-full bg-slate-50 p-6">

    <!-- HEADER -->
    <div
      class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <div class="flex items-center gap-2">
          <Clock :size="24" class="text-slate-600" />

          <h1
            class="text-2xl font-bold tracking-tight text-slate-800"
          >
            Shift Kerja
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola jadwal dan jam kerja shift karyawan.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
        @click="openCreateModal"
      >
        <Plus :size="17" />
        Tambah Shift
      </button>
    </div>

    <!-- SUCCESS -->
    <div
      v-if="success"
      class="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ success }}
    </div>

    <!-- ERROR -->
    <div
      v-if="error && !modalOpen"
      class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <!-- FILTER -->
    <div
      class="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div class="flex flex-col gap-3 lg:flex-row">

        <div class="flex-1">
          <label
            class="mb-1.5 block text-xs font-semibold text-slate-500"
          >
            Cari Shift
          </label>

          <div class="flex gap-2">
            <div class="relative flex-1">
              <Search
                :size="16"
                class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                v-model="search"
                type="text"
                placeholder="Cari kode atau nama shift..."
                class="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-4 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                @keyup.enter="handleSearch"
              />
            </div>

            <button
              type="button"
              class="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
              @click="handleSearch"
            >
              Cari
            </button>

            <button
              v-if="search"
              type="button"
              class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
              @click="clearSearch"
            >
              Reset
            </button>
          </div>
        </div>

        <div class="w-full lg:w-48">
          <label
            class="mb-1.5 block text-xs font-semibold text-slate-500"
          >
            Status
          </label>

          <select
            v-model="statusFilter"
            class="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            @change="handleStatusChange"
          >
            <option value="all">
              Semua Status
            </option>

            <option value="active">
              Aktif
            </option>

            <option value="inactive">
              Nonaktif
            </option>
          </select>
        </div>

      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <!-- LOADING -->
      <div
        v-if="loading"
        class="flex items-center justify-center px-6 py-16"
      >
        <div class="text-center">
          <div
            class="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-700"
          ></div>

          <p class="mt-3 text-sm text-slate-500">
            Memuat data shift...
          </p>
        </div>
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="shifts.length === 0"
        class="px-6 py-16 text-center"
      >
        <div
          class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400"
        >
          <Clock :size="26" />
        </div>

        <h3
          class="mt-4 text-sm font-semibold text-slate-700"
        >
          Belum ada shift
        </h3>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          Tambahkan shift untuk mulai mengatur jam kerja karyawan.
        </p>

        <button
          type="button"
          class="mt-4 rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          @click="openCreateModal"
        >
          Tambah Shift
        </button>
      </div>

      <!-- DATA -->
      <div v-else class="overflow-x-auto">
        <table class="min-w-full text-sm">

          <thead class="border-b border-slate-200 bg-slate-50">
            <tr>
              <th
                class="px-5 py-4 text-left font-semibold text-slate-500"
              >
                Kode
              </th>

              <th
                class="px-5 py-4 text-left font-semibold text-slate-500"
              >
                Nama Shift
              </th>

              <th
                class="px-5 py-4 text-left font-semibold text-slate-500"
              >
                Jam Kerja
              </th>

              <th
                class="px-5 py-4 text-left font-semibold text-slate-500"
              >
                Toleransi
              </th>

              <th
                class="px-5 py-4 text-left font-semibold text-slate-500"
              >
                Status
              </th>

              <th
                class="px-5 py-4 text-right font-semibold text-slate-500"
              >
                Aksi
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">

            <tr
              v-for="shift in shifts"
              :key="shift.id"
              class="transition hover:bg-slate-50"
            >

              <td class="px-5 py-4">
                <span
                  class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700"
                >
                  {{ shift.code }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="font-semibold text-slate-800">
                  {{ shift.name }}
                </div>

                <div
                  v-if="shift.description"
                  class="mt-1 max-w-xs truncate text-xs text-slate-400"
                >
                  {{ shift.description }}
                </div>
              </td>

              <td class="px-5 py-4">
                <div
                  class="flex items-center gap-2 text-slate-700"
                >
                  <Clock :size="15" />

                  <span class="font-medium">
                    {{ formatTime(shift.start_time) }}
                    -
                    {{ formatTime(shift.end_time) }}
                  </span>
                </div>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ shift.late_tolerance }} menit
              </td>

              <td class="px-5 py-4">
                <span
                  v-if="shift.is_active"
                  class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                >
                  Aktif
                </span>

                <span
                  v-else
                  class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500"
                >
                  Nonaktif
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex justify-end gap-2">

                  <button
                    type="button"
                    title="Edit"
                    class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
                    @click="openEditModal(shift)"
                  >
                    <Pencil :size="15" />
                  </button>

                  <button
                    type="button"
                    title="Hapus"
                    class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-white text-red-600 transition hover:bg-red-50"
                    @click="deleteShift(shift)"
                  >
                    <Trash2 :size="15" />
                  </button>

                </div>
              </td>

            </tr>

          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div
        v-if="!loading && shifts.length > 0"
        class="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-xs text-slate-500">
          {{ pageInfo }}
        </p>

        <div class="flex items-center gap-1">

          <button
            type="button"
            class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="pagination.current_page === 1"
            @click="goToPage(pagination.current_page - 1)"
          >
            Sebelumnya
          </button>

          <button
            v-for="page in pagination.last_page"
            :key="page"
            type="button"
            class="min-w-8 rounded-lg px-2 py-1.5 text-xs font-medium"
            :class="
              page === pagination.current_page
                ? 'bg-slate-800 text-white'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
            "
            @click="goToPage(page)"
          >
            {{ page }}
          </button>

          <button
            type="button"
            class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="
              pagination.current_page ===
              pagination.last_page
            "
            @click="goToPage(pagination.current_page + 1)"
          >
            Berikutnya
          </button>

        </div>
      </div>

    </div>

    <!-- MODAL -->
    <Transition name="modal">

      <div
        v-if="modalOpen"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
        @click.self="closeModal"
      >

        <div
          class="w-full max-w-xl overflow-hidden rounded-xl bg-white shadow-2xl"
        >

          <!-- HEADER -->
          <div
            class="flex items-center justify-between border-b border-slate-200 px-6 py-5"
          >
            <div>
              <h2 class="text-lg font-bold text-slate-800">
                {{
                  editMode
                    ? "Edit Shift"
                    : "Tambah Shift"
                }}
              </h2>

              <p class="mt-1 text-xs text-slate-500">
                {{
                  editMode
                    ? "Perbarui informasi shift."
                    : "Tambahkan shift baru untuk karyawan."
                }}
              </p>
            </div>

            <button
              type="button"
              class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              @click="closeModal"
            >
              <X :size="18" />
            </button>
          </div>

          <!-- BODY -->
          <form
            class="max-h-[75vh] overflow-y-auto px-6 py-5"
            @submit.prevent="saveShift"
          >

            <div
              v-if="error"
              class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {{ error }}
            </div>

            <div class="grid gap-4 sm:grid-cols-2">

              <!-- CODE -->
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Kode Shift
                  <span class="text-red-500">*</span>
                </label>

                <input
                  v-model="form.code"
                  type="text"
                  placeholder="Contoh: P"
                  maxlength="20"
                  class="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm uppercase outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />

                <p
                  v-if="fieldError('code')"
                  class="mt-1 text-xs text-red-500"
                >
                  {{ fieldError("code") }}
                </p>
              </div>

              <!-- NAME -->
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Nama Shift
                  <span class="text-red-500">*</span>
                </label>

                <input
                  v-model="form.name"
                  type="text"
                  placeholder="Contoh: Shift Pagi"
                  maxlength="100"
                  class="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />

                <p
                  v-if="fieldError('name')"
                  class="mt-1 text-xs text-red-500"
                >
                  {{ fieldError("name") }}
                </p>
              </div>

              <!-- START -->
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Jam Masuk
                  <span class="text-red-500">*</span>
                </label>

                <input
                  v-model="form.start_time"
                  type="time"
                  class="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />

                <p
                  v-if="fieldError('start_time')"
                  class="mt-1 text-xs text-red-500"
                >
                  {{ fieldError("start_time") }}
                </p>
              </div>

              <!-- END -->
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Jam Pulang
                  <span class="text-red-500">*</span>
                </label>

                <input
                  v-model="form.end_time"
                  type="time"
                  class="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />

                <p
                  v-if="fieldError('end_time')"
                  class="mt-1 text-xs text-red-500"
                >
                  {{ fieldError("end_time") }}
                </p>
              </div>

              <!-- TOLERANCE -->
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Toleransi Keterlambatan
                </label>

                <div class="relative">
                  <input
                    v-model.number="form.late_tolerance"
                    type="number"
                    min="0"
                    max="180"
                    class="w-full rounded-lg border border-slate-200 px-4 py-2.5 pr-16 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  />

                  <span
                    class="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                  >
                    menit
                  </span>
                </div>

                <p
                  v-if="fieldError('late_tolerance')"
                  class="mt-1 text-xs text-red-500"
                >
                  {{ fieldError("late_tolerance") }}
                </p>
              </div>

              <!-- STATUS -->
              <div>
                <label
                  class="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Status
                </label>

                <select
                  v-model="form.is_active"
                  class="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                >
                  <option :value="true">
                    Aktif
                  </option>

                  <option :value="false">
                    Nonaktif
                  </option>
                </select>
              </div>

              <!-- DESCRIPTION -->
              <div class="sm:col-span-2">
                <label
                  class="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Keterangan
                </label>

                <textarea
                  v-model="form.description"
                  rows="3"
                  placeholder="Keterangan shift..."
                  maxlength="255"
                  class="w-full resize-none rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                ></textarea>
              </div>

            </div>

            <!-- FOOTER -->
            <div
              class="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5"
            >
              <button
                type="button"
                class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                :disabled="saving"
                @click="closeModal"
              >
                Batal
              </button>

              <button
                type="submit"
                class="rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="saving"
              >
                {{
                  saving
                    ? "Menyimpan..."
                    : editMode
                      ? "Simpan Perubahan"
                      : "Simpan Shift"
                }}
              </button>
            </div>

          </form>
        </div>
      </div>

    </Transition>
  </div>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-active > div,
.modal-leave-active > div {
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from > div,
.modal-leave-to > div {
  transform: scale(0.97);
  opacity: 0;
}
</style>
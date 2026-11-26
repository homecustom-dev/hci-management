<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  CalendarDays,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  LockKeyhole,
  Clock3,
  CheckCircle2,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

const data = ref<any[]>([]);
const loading = ref(false);

const search = ref("");
const status = ref("");

const showForm = ref(false);
const editingItem = ref<any>(null);

const showDelete = ref(false);
const deletingItem = ref<any>(null);
const deletingLoading = ref(false);

const form = ref({
  code: "",
  name: "",
  period_start: "",
  period_end: "",
  payroll_date: "",
  status: "draft",
  notes: "",
});

const stats = computed(() => ({
  total: data.value.length,
  draft: data.value.filter(
    (item) => item.status === "draft"
  ).length,
  processing: data.value.filter(
    (item) => item.status === "processing"
  ).length,
  completed: data.value.filter(
    (item) => item.status === "completed"
  ).length,
}));

function statusLabel(value: string) {
  const labels: Record<string, string> = {
    draft: "Draft",
    processing: "Sedang Diproses",
    completed: "Selesai",
    locked: "Dikunci",
  };

  return labels[value] ?? value;
}

function statusClass(value: string) {
  const classes: Record<string, string> = {
    draft:
      "bg-slate-100 text-slate-700 border-slate-200",

    processing:
      "bg-amber-50 text-amber-700 border-amber-100",

    completed:
      "bg-emerald-50 text-emerald-700 border-emerald-100",

    locked:
      "bg-red-50 text-red-700 border-red-100",
  };

  return classes[value] ?? "bg-slate-50 text-slate-600";
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function resetForm() {
  form.value = {
    code: "",
    name: "",
    period_start: "",
    period_end: "",
    payroll_date: "",
    status: "draft",
    notes: "",
  };
}

function openCreate() {
  editingItem.value = null;
  resetForm();
  showForm.value = true;
}

function openEdit(item: any) {
  editingItem.value = item;

  form.value = {
    code: item.code ?? "",
    name: item.name ?? "",
    period_start: item.period_start
      ? item.period_start.substring(0, 10)
      : "",
    period_end: item.period_end
      ? item.period_end.substring(0, 10)
      : "",
    payroll_date: item.payroll_date
      ? item.payroll_date.substring(0, 10)
      : "",
    status: item.status ?? "draft",
    notes: item.notes ?? "",
  };

  showForm.value = true;
}

function closeForm() {
  if (loading.value) return;

  showForm.value = false;
  editingItem.value = null;
  resetForm();
}

async function loadData() {
  loading.value = true;

  try {
    const response = await api.get(
      "/payroll/periods",
      {
        params: {
          search:
            search.value || undefined,
          status:
            status.value || undefined,
          per_page: 100,
        },
      }
    );

    data.value =
      response.data.data ?? [];
  } catch (error: any) {
    console.error(error);

    alert(
      error?.response?.data?.message ??
        "Gagal memuat periode payroll."
    );
  } finally {
    loading.value = false;
  }
}

async function saveForm() {
  if (!form.value.code.trim()) {
    alert("Kode periode wajib diisi.");
    return;
  }

  if (!form.value.name.trim()) {
    alert("Nama periode wajib diisi.");
    return;
  }

  if (!form.value.period_start) {
    alert("Tanggal mulai wajib diisi.");
    return;
  }

  if (!form.value.period_end) {
    alert("Tanggal selesai wajib diisi.");
    return;
  }

  if (
    form.value.period_end <
    form.value.period_start
  ) {
    alert(
      "Tanggal selesai tidak boleh sebelum tanggal mulai."
    );
    return;
  }

  loading.value = true;

  try {
    if (editingItem.value) {
      await api.put(
        `/payroll/periods/${editingItem.value.id}`,
        form.value
      );

      alert(
        "Periode payroll berhasil diperbarui."
      );
    } else {
      await api.post(
        "/payroll/periods",
        form.value
      );

      alert(
        "Periode payroll berhasil dibuat."
      );
    }

    closeForm();
    await loadData();
  } catch (error: any) {
    console.error(error);

    const errors =
      error?.response?.data?.errors;

    if (errors) {
      const firstError =
        Object.values(errors)[0] as string[];

      alert(firstError?.[0] ?? "Data tidak valid.");
    } else {
      alert(
        error?.response?.data?.message ??
          "Gagal menyimpan periode payroll."
      );
    }
  } finally {
    loading.value = false;
  }
}

function openDelete(item: any) {
  deletingItem.value = item;
  showDelete.value = true;
}

function closeDelete() {
  if (deletingLoading.value) return;

  showDelete.value = false;
  deletingItem.value = null;
}

async function confirmDelete() {
  if (!deletingItem.value) return;

  deletingLoading.value = true;

  try {
    await api.delete(
      `/payroll/periods/${deletingItem.value.id}`
    );

    alert(
      "Periode payroll berhasil dihapus."
    );

    closeDelete();
    await loadData();
  } catch (error: any) {
    alert(
      error?.response?.data?.message ??
        "Gagal menghapus periode payroll."
    );
  } finally {
    deletingLoading.value = false;
  }
}

function canEdit(item: any) {
  return [
    "draft",
  ].includes(item.status);
}

function canDelete(item: any) {
  return item.status === "draft";
}

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
    >
      <div>
        <div class="flex items-center gap-2">
          <CalendarDays
            :size="24"
            class="text-slate-700"
          />

          <h1 class="text-2xl font-bold text-slate-800">
            Periode Payroll
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola periode penggajian sebelum proses payroll dimulai.
        </p>
      </div>

      <BaseButton @click="openCreate">
        <Plus :size="16" />
        Tambah Periode
      </BaseButton>
    </div>

    <!-- STAT -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-4">

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              TOTAL PERIODE
            </p>

            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ stats.total }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <CalendarDays :size="19" />
          </div>
        </div>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              DRAFT
            </p>

            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ stats.draft }}
            </p>
          </div>

          <Clock3
            :size="20"
            class="text-slate-500"
          />
        </div>
      </div>

      <div
        class="rounded-xl border border-amber-200 bg-white p-5 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-amber-600">
              DIPROSES
            </p>

            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ stats.processing }}
            </p>
          </div>

          <Clock3
            :size="20"
            class="text-amber-600"
          />
        </div>
      </div>

      <div
        class="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-emerald-600">
              SELESAI
            </p>

            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ stats.completed }}
            </p>
          </div>

          <CheckCircle2
            :size="20"
            class="text-emerald-600"
          />
        </div>
      </div>

    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div class="flex flex-col gap-4 md:flex-row md:items-end">

        <div class="flex-1">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Cari
          </label>

          <div class="relative">
            <Search
              :size="16"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="search"
              type="text"
              placeholder="Kode atau nama periode..."
              class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
              @keyup.enter="loadData"
            />
          </div>
        </div>

        <div class="w-full md:w-52">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Status
          </label>

          <select
            v-model="status"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">
              Semua Status
            </option>

            <option value="draft">
              Draft
            </option>

            <option value="processing">
              Sedang Diproses
            </option>

            <option value="completed">
              Selesai
            </option>

            <option value="locked">
              Dikunci
            </option>
          </select>
        </div>

        <div class="flex gap-2">

          <BaseButton
            variant="secondary"
            :loading="loading"
            @click="loadData"
          >
            <RefreshCw :size="16" />
            Refresh
          </BaseButton>

          <BaseButton
            :loading="loading"
            @click="loadData"
          >
            <Search :size="16" />
            Cari
          </BaseButton>

        </div>

      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <div
        class="border-b border-slate-100 px-5 py-4"
      >
        <h2 class="font-semibold text-slate-800">
          Daftar Periode Payroll
        </h2>

        <p class="mt-1 text-xs text-slate-500">
          Periode yang menjadi dasar proses penggajian.
        </p>
      </div>

      <div class="overflow-x-auto">

        <table class="min-w-[1000px] w-full text-sm">

          <thead class="bg-slate-50 text-xs text-slate-500">

            <tr>
              <th class="px-5 py-3 text-left">
                KODE
              </th>

              <th class="px-5 py-3 text-left">
                PERIODE
              </th>

              <th class="px-5 py-3 text-left">
                TANGGAL PAYROLL
              </th>

              <th class="px-5 py-3 text-center">
                STATUS
              </th>

              <th class="px-5 py-3 text-center">
                AKSI
              </th>
            </tr>

          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >

            <tr
              v-for="item in data"
              :key="item.id"
              class="hover:bg-slate-50"
            >

              <td class="px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ item.code }}
                </p>

                <p class="mt-1 text-xs text-slate-500">
                  {{ item.name }}
                </p>
              </td>

              <td class="px-5 py-4">
                <p class="font-medium text-slate-700">
                  {{ formatDate(item.period_start) }}
                  -
                  {{ formatDate(item.period_end) }}
                </p>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ formatDate(item.payroll_date) }}
              </td>

              <td class="px-5 py-4 text-center">

                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold"
                  :class="statusClass(item.status)"
                >
                  {{ statusLabel(item.status) }}
                </span>

              </td>

              <td class="px-5 py-4">

                <div class="flex justify-center gap-2">

                  <BaseActionButton
                    v-if="canEdit(item)"
                    variant="primary"
                    title="Edit"
                    @click="openEdit(item)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    v-if="canDelete(item)"
                    variant="danger"
                    title="Hapus"
                    @click="openDelete(item)"
                  >
                    <Trash2 :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    v-if="item.status === 'locked'"
                    title="Terkunci"
                    disabled
                  >
                    <LockKeyhole :size="15" />
                  </BaseActionButton>

                </div>

              </td>

            </tr>

            <tr v-if="!loading && data.length === 0">
              <td
                colspan="5"
                class="px-5 py-12 text-center"
              >
                <CalendarDays
                  :size="32"
                  class="mx-auto text-slate-300"
                />

                <p class="mt-3 font-medium text-slate-600">
                  Belum ada periode payroll.
                </p>

                <p class="mt-1 text-xs text-slate-400">
                  Buat periode payroll untuk memulai proses penggajian.
                </p>
              </td>
            </tr>

            <tr v-if="loading">
              <td
                colspan="5"
                class="px-5 py-12 text-center"
              >
                <div
                  class="inline-flex items-center gap-2 text-sm text-slate-500"
                >
                  <span
                    class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
                  />

                  Memuat periode payroll...
                </div>
              </td>
            </tr>

          </tbody>

        </table>

      </div>
    </div>

    <!-- FORM MODAL -->
    <div
      v-if="showForm"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="closeForm"
    >

      <div
        class="w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-xl"
      >

        <div
          class="border-b border-slate-100 px-6 py-5"
        >
          <div class="flex items-center gap-3">

            <div
              class="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700"
            >
              <CalendarDays :size="19" />
            </div>

            <div>
              <h2 class="text-lg font-semibold text-slate-800">
                {{
                  editingItem
                    ? "Edit Periode Payroll"
                    : "Tambah Periode Payroll"
                }}
              </h2>

              <p class="mt-1 text-xs text-slate-500">
                Tentukan periode yang akan digunakan untuk penggajian.
              </p>
            </div>

          </div>
        </div>

        <form
          class="space-y-5 px-6 py-5"
          @submit.prevent="saveForm"
        >

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">

            <div>
              <label
                class="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Kode Periode
              </label>

              <input
                v-model="form.code"
                type="text"
                placeholder="PAY-2026-11"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label
                class="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Nama Periode
              </label>

              <input
                v-model="form.name"
                type="text"
                placeholder="Payroll November 2026"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </div>

          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-3">

            <div>
              <label
                class="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Tanggal Mulai
              </label>

              <input
                v-model="form.period_start"
                type="date"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                class="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Tanggal Selesai
              </label>

              <input
                v-model="form.period_end"
                type="date"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                class="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Tanggal Payroll
              </label>

              <input
                v-model="form.payroll_date"
                type="date"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

          </div>

          <div
            v-if="editingItem"
          >
            <label
              class="mb-1.5 block text-xs font-medium text-slate-600"
            >
              Status
            </label>

            <select
              v-model="form.status"
              class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="draft">
                Draft
              </option>

              <option value="processing">
                Sedang Diproses
              </option>

              <option value="completed">
                Selesai
              </option>

              <option value="locked">
                Dikunci
              </option>
            </select>
          </div>

          <div>
            <label
              class="mb-1.5 block text-xs font-medium text-slate-600"
            >
              Catatan
            </label>

            <textarea
              v-model="form.notes"
              rows="3"
              placeholder="Catatan periode payroll..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </div>

          <div
            class="flex items-center justify-end gap-2 border-t border-slate-100 pt-4"
          >

            <BaseButton
              variant="secondary"
              type="button"
              :disabled="loading"
              @click="closeForm"
            >
              Batal
            </BaseButton>

            <BaseButton
              type="submit"
              :loading="loading"
            >
              {{
                editingItem
                  ? "Simpan Perubahan"
                  : "Simpan Periode"
              }}
            </BaseButton>

          </div>

        </form>

      </div>

    </div>

    <!-- DELETE -->
    <BaseDeleteModal
      :show="showDelete"
      title="Hapus Periode Payroll"
      description="Apakah Anda yakin ingin menghapus periode payroll berikut?"
      :item-name="deletingItem?.name ?? ''"
      :item-code="deletingItem?.code ?? ''"
      :loading="deletingLoading"
      @close="closeDelete"
      @confirm="confirmDelete"
    />

  </div>
</template>
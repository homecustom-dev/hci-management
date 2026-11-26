
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import api from "@/services/api";
import {
  RefreshCw,
  Plus,
  CalendarDays,
  Wallet,
  CheckCircle2,
  LockKeyhole,
  Clock3,
  X,
} from "lucide-vue-next";

interface PayrollPeriod {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  status: string;
  notes?: string | null;
  total_employees?: number;
  total_amount?: number;
}

const periods = ref<PayrollPeriod[]>([]);
const loading = ref(false);
const saving = ref(false);
const actionLoading = ref<number | null>(null);

const error = ref("");
const success = ref("");

const search = ref("");
const statusFilter = ref("all");

const showCreate = ref(false);

const form = ref({
  start_date: "",
  notes: "",
});

const filteredPeriods = computed(() => {
  const keyword = search.value.toLowerCase().trim();

  return periods.value.filter((item) => {
    const matchesSearch =
      !keyword ||
      item.name?.toLowerCase().includes(keyword) ||
      String(item.id).includes(keyword);

    const matchesStatus =
      statusFilter.value === "all" ||
      item.status === statusFilter.value;

    return matchesSearch && matchesStatus;
  });
});

const summary = computed(() => ({
  total: periods.value.length,
  open: periods.value.filter((p) => p.status === "open").length,
  processed: periods.value.filter((p) => p.status === "processed").length,
  closed: periods.value.filter((p) => p.status === "closed").length,
}));

function unwrap(response: any): any[] {
  let value = response?.data;

  if (value?.data !== undefined) value = value.data;
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;

  return [];
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    open: "Terbuka",
    processed: "Diproses",
    closed: "Ditutup",
  };

  return labels[status] ?? status;
}

async function loadPeriods() {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/hrd/payroll-periods");
    periods.value = unwrap(response);
  } catch (err: any) {
    console.error(err);

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data periode payroll.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  error.value = "";
  success.value = "";

  form.value = {
    start_date: "",
    notes: "",
  };

  showCreate.value = true;
}

async function createPeriod() {
  error.value = "";
  success.value = "";

  if (!form.value.start_date) {
    error.value = "Tanggal mulai periode wajib diisi.";
    return;
  }

  const selectedDate = new Date(
    `${form.value.start_date}T00:00:00`
  );

  if (selectedDate.getDate() !== 24) {
    error.value = "Periode payroll harus dimulai tanggal 24.";
    return;
  }

  saving.value = true;

  try {
    await api.post("/hrd/payroll-periods", {
      start_date: form.value.start_date,
      notes: form.value.notes || null,
    });

    showCreate.value = false;
    success.value = "Periode payroll berhasil dibuat.";

    await loadPeriods();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal membuat periode payroll.";

    const errors = err.response?.data?.errors;

    if (errors) {
      error.value = Object.values(errors).flat().join(" ");
    }
  } finally {
    saving.value = false;
  }
}

async function processPeriod(item: PayrollPeriod) {
  if (
    !window.confirm(
      `Proses payroll untuk ${item.name}?`
    )
  ) return;

  error.value = "";
  success.value = "";
  actionLoading.value = item.id;

  try {
    await api.patch(
      `/hrd/payroll-periods/${item.id}/process`
    );

    success.value = "Payroll berhasil diproses.";
    await loadPeriods();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Payroll gagal diproses.";
  } finally {
    actionLoading.value = null;
  }
}

async function closePeriod(item: PayrollPeriod) {
  if (
    !window.confirm(
      `Tutup periode ${item.name}? Periksa kembali hasil payroll sebelum melanjutkan.`
    )
  ) return;

  error.value = "";
  success.value = "";
  actionLoading.value = item.id;

  try {
    await api.patch(
      `/hrd/payroll-periods/${item.id}/close`
    );

    success.value = "Periode payroll berhasil ditutup.";
    await loadPeriods();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Periode payroll gagal ditutup.";
  } finally {
    actionLoading.value = null;
  }
}

onMounted(loadPeriods);
</script>

<template>
  <main class="min-h-full space-y-6 bg-slate-50 pb-8">

    <!-- HEADER -->
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-xs font-medium tracking-wide text-slate-400">
          FINANCE / PAYROLL
        </p>

        <h1 class="mt-2 text-2xl font-semibold text-slate-900">
          Penggajian Karyawan
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Pengelolaan periode dan proses penggajian karyawan.
        </p>
      </div>

      <div class="flex gap-2">
        <button
          @click="loadPeriods"
          :disabled="loading"
          class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw
            :size="16"
            :class="{ 'animate-spin': loading }"
          />
          Refresh
        </button>

        <button
          @click="openCreate"
          class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus :size="17" />
          Buat Periode
        </button>
      </div>
    </header>

    <!-- ALERT -->
    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <div
      v-if="success"
      class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ success }}
    </div>

    <!-- SUMMARY -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Periode</p>
        <p class="mt-3 text-2xl font-semibold text-slate-900">
          {{ loading ? "..." : summary.total }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Terbuka</p>
          <Clock3 :size="18" class="text-amber-600" />
        </div>
        <p class="mt-3 text-2xl font-semibold text-amber-700">
          {{ loading ? "..." : summary.open }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Diproses</p>
          <CheckCircle2 :size="18" class="text-blue-600" />
        </div>
        <p class="mt-3 text-2xl font-semibold text-blue-700">
          {{ loading ? "..." : summary.processed }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Ditutup</p>
          <LockKeyhole :size="18" class="text-emerald-600" />
        </div>
        <p class="mt-3 text-2xl font-semibold text-emerald-700">
          {{ loading ? "..." : summary.closed }}
        </p>
      </div>
    </section>

    <!-- JADWAL PENGGAJIAN HCI -->
    <section class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="rounded-xl border border-amber-200 bg-white p-5">
        <div class="flex items-center gap-3">
          <div class="rounded-lg bg-amber-50 p-3 text-amber-600">
            <CalendarDays :size="22" />
          </div>
          <div>
            <p class="text-sm text-slate-500">Jadwal Tutup Buku</p>
            <p class="text-2xl font-bold text-slate-900">
              Tanggal 5
            </p>
            <p class="text-xs text-slate-500">
              Batas rekap data penggajian
            </p>
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-emerald-200 bg-white p-5">
        <div class="flex items-center gap-3">
          <div class="rounded-lg bg-emerald-50 p-3 text-emerald-600">
            <Wallet :size="22" />
          </div>
          <div>
            <p class="text-sm text-slate-500">
              Jadwal Pembayaran Gaji
            </p>
            <p class="text-2xl font-bold text-slate-900">
              Tanggal 10
            </p>
            <p class="text-xs text-slate-500">
              Pembayaran gaji karyawan
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- KETENTUAN PERIODE -->
    <section class="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
      <CalendarDays
        :size="19"
        class="mt-0.5 shrink-0 text-blue-600"
      />
      <div>
        <p class="text-sm font-semibold text-blue-900">
          Ketentuan Periode Payroll
        </p>
        <p class="mt-1 text-sm leading-6 text-blue-800">
          Periode penggajian dimulai tanggal 24 dan berakhir tanggal 23
          bulan berikutnya. Tutup buku dilakukan setiap tanggal 5,
          sedangkan pembayaran gaji dilakukan setiap tanggal 10.
        </p>
      </div>
    </section>

    <!-- FILTER -->
    <section class="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <input
        v-model="search"
        type="text"
        placeholder="Cari nama periode..."
        class="min-w-[220px] flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
      />

      <select
        v-model="statusFilter"
        class="min-w-[170px] rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
      >
        <option value="all">Semua Status</option>
        <option value="open">Terbuka</option>
        <option value="processed">Diproses</option>
        <option value="closed">Ditutup</option>
      </select>
    </section>

    <!-- PERIOD TABLE -->
    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="border-b border-slate-100 px-5 py-4">
        <h2 class="text-sm font-semibold text-slate-800">
          Daftar Periode Penggajian
        </h2>
        <p class="mt-1 text-xs text-slate-400">
          {{ filteredPeriods.length }} periode ditemukan
        </p>
      </div>

      <div
        v-if="loading"
        class="p-10 text-center text-sm text-slate-400"
      >
        Memuat periode payroll...
      </div>

      <div
        v-else-if="filteredPeriods.length === 0"
        class="p-12 text-center"
      >
        <Wallet :size="30" class="mx-auto text-slate-300" />
        <p class="mt-3 text-sm font-medium text-slate-600">
          Belum ada periode payroll
        </p>
        <p class="mt-1 text-xs text-slate-400">
          Buat periode baru untuk memulai pengelolaan penggajian.
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[850px] text-left">
          <thead class="bg-slate-50">
            <tr class="text-xs text-slate-500">
              <th class="px-5 py-3 font-medium">Periode</th>
              <th class="px-5 py-3 font-medium">Tanggal Mulai</th>
              <th class="px-5 py-3 font-medium">Tanggal Akhir</th>
              <th class="px-5 py-3 font-medium">Catatan</th>
              <th class="px-5 py-3 font-medium">Status</th>
              <th class="px-5 py-3 text-center font-medium">
                Tindakan
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="item in filteredPeriods"
              :key="item.id"
              class="hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-sm font-medium text-slate-800">
                {{ item.name }}
              </td>

              <td class="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                {{ formatDate(item.start_date) }}
              </td>

              <td class="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                {{ formatDate(item.end_date) }}
              </td>

              <td class="max-w-[200px] truncate px-5 py-4 text-xs text-slate-500">
                {{ item.notes || "-" }}
              </td>

              <td class="px-5 py-4">
                <span
                  class="rounded-md px-2.5 py-1 text-xs font-medium"
                  :class="{
                    'bg-amber-50 text-amber-700': item.status === 'open',
                    'bg-blue-50 text-blue-700': item.status === 'processed',
                    'bg-emerald-50 text-emerald-700': item.status === 'closed',
                  }"
                >
                  {{ statusLabel(item.status) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex justify-center gap-2">
                  <button
                    v-if="item.status === 'open'"
                    @click="processPeriod(item)"
                    :disabled="actionLoading === item.id"
                    class="rounded-md bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                  >
                    {{
                      actionLoading === item.id
                        ? "Memproses..."
                        : "Proses"
                    }}
                  </button>

                  <button
                    v-if="item.status === 'processed'"
                    @click="closePeriod(item)"
                    :disabled="actionLoading === item.id"
                    class="rounded-md bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {{
                      actionLoading === item.id
                        ? "Memproses..."
                        : "Tutup Periode"
                    }}
                  </button>

                  <span
                    v-if="item.status === 'closed'"
                    class="text-xs text-slate-400"
                  >
                    Selesai
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- CREATE MODAL -->
    <div
      v-if="showCreate"
      class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="showCreate = false"
    >
      <div class="my-auto w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 class="text-lg font-semibold text-slate-900">
              Buat Periode Payroll
            </h2>
            <p class="mt-1 text-xs text-slate-400">
              Tentukan tanggal mulai periode penggajian.
            </p>
          </div>

          <button
            @click="showCreate = false"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <form
          @submit.prevent="createPeriod"
          class="space-y-5 p-6"
        >
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Tanggal Mulai *
            </label>

            <input
              v-model="form.start_date"
              type="date"
              required
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            />

            <p class="mt-1.5 text-xs text-slate-400">
              Harus tanggal 24. Tanggal akhir akan otomatis menjadi
              tanggal 23 bulan berikutnya.
            </p>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Catatan
            </label>

            <textarea
              v-model="form.notes"
              rows="3"
              maxlength="2000"
              placeholder="Catatan tambahan (opsional)"
              class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            ></textarea>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              @click="showCreate = false"
              class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving"
              class="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Periode" }}
            </button>
          </div>
        </form>
      </div>
    </div>

  </main>
</template>

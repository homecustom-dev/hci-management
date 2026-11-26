<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Check,
  X,
  RefreshCw,
  ClipboardCheck,
} from "lucide-vue-next";

const router = useRouter();

/* =========================================================
 * STATE
 * ========================================================= */

const loading = ref(false);
const deleteLoading = ref(false);
const approveLoadingId = ref<number | null>(null);
const rejectLoading = ref(false);
const detailLoading = ref(false);

const data = ref<any[]>([]);

const total = ref(0);
const currentPage = ref(1);
const lastPage = ref(1);

const search = ref("");
const approvalStatus = ref("");
const correctionType = ref("");
const date = ref("");

const showDeleteModal = ref(false);
const selectedDelete = ref<any>(null);

const showRejectModal = ref(false);
const selectedReject = ref<any>(null);
const rejectionReason = ref("");

const showDetailModal = ref(false);
const selectedDetail = ref<any>(null);

/* =========================================================
 * STATS
 * ========================================================= */

const stats = computed(() => {
  return {
    total: total.value,

    pending: data.value.filter(
      (item) => item.approval_status === "pending"
    ).length,

    approved: data.value.filter(
      (item) => item.approval_status === "approved"
    ).length,

    rejected: data.value.filter(
      (item) => item.approval_status === "rejected"
    ).length,
  };
});

/* =========================================================
 * FORMAT
 * ========================================================= */

function formatDate(value: string | null | undefined) {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";

  return new Date(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* =========================================================
 * LABEL
 * ========================================================= */

function correctionTypeLabel(type: string) {
  const map: Record<string, string> = {
    manual: "Input Absensi Manual",
    check_in: "Koreksi Check-In",
    check_out: "Koreksi Check-Out",
    change: "Perubahan Absensi",
  };

  return map[type] ?? type ?? "-";
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    present: "Hadir",
    late: "Terlambat",
    izin: "Izin",
    sick: "Sakit",
    wfh: "WFH",
    dinas: "Dinas",
    cuti: "Cuti",
    alpa: "Alpa",
    holiday: "Libur",
  };

  return map[status] ?? status ?? "-";
}

function approvalLabel(status: string) {
  const map: Record<string, string> = {
    pending: "Menunggu",
    approved: "Disetujui",
    rejected: "Ditolak",
  };

  return map[status] ?? status ?? "-";
}

/* =========================================================
 * CLASS
 * ========================================================= */

function approvalClass(status: string) {
  if (status === "approved") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (status === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function statusClass(status: string) {
  const classes: Record<string, string> = {
    present: "border-emerald-200 bg-emerald-50 text-emerald-700",
    late: "border-orange-200 bg-orange-50 text-orange-700",
    izin: "border-blue-200 bg-blue-50 text-blue-700",
    sick: "border-purple-200 bg-purple-50 text-purple-700",
    wfh: "border-cyan-200 bg-cyan-50 text-cyan-700",
    dinas: "border-indigo-200 bg-indigo-50 text-indigo-700",
    cuti: "border-pink-200 bg-pink-50 text-pink-700",
    alpa: "border-red-200 bg-red-50 text-red-700",
    holiday: "border-slate-200 bg-slate-50 text-slate-700",
  };

  return (
    classes[status] ??
    "border-slate-200 bg-slate-50 text-slate-700"
  );
}

/* =========================================================
 * LOAD DATA
 * ========================================================= */

async function loadData(page = 1) {
  loading.value = true;

  try {
    const response = await api.get(
      "/attendance/corrections",
      {
        params: {
          page,

          search:
            search.value.trim() ||
            undefined,

          approval_status:
            approvalStatus.value ||
            undefined,

          correction_type:
            correctionType.value ||
            undefined,

          date:
            date.value ||
            undefined,

          per_page: 20,
        },
      }
    );

    /*
     * Laravel paginator:
     *
     * {
     *   data: [
     *      ...
     *   ],
     *   current_page: 1,
     *   last_page: 2,
     *   total: 30
     * }
     */

    data.value = Array.isArray(response.data.data)
      ? response.data.data
      : [];

    total.value = Number(
      response.data.total ?? 0
    );

    currentPage.value = Number(
      response.data.current_page ?? 1
    );

    lastPage.value = Number(
      response.data.last_page ?? 1
    );
  } catch (error: any) {
    console.error(
      "Gagal mengambil data koreksi:",
      error
    );

    alert(
      error.response?.data?.message ??
        "Gagal mengambil data koreksi absensi."
    );
  } finally {
    loading.value = false;
  }
}

/* =========================================================
 * FILTER
 * ========================================================= */

function resetFilter() {
  search.value = "";
  approvalStatus.value = "";
  correctionType.value = "";
  date.value = "";

  loadData(1);
}

/* =========================================================
 * CREATE / EDIT
 * ========================================================= */

function goCreate() {
  router.push({
    name: "attendance-correction-create",
  });
}

function goEdit(item: any) {
  if (item.approval_status !== "pending") {
    return;
  }

  router.push({
    name: "attendance-correction-edit",
    params: {
      id: item.id,
    },
  });
}

/* =========================================================
 * DETAIL
 * ========================================================= */

async function openDetail(item: any) {
  showDetailModal.value = true;
  selectedDetail.value = item;
  detailLoading.value = true;

  try {
    const response = await api.get(
      `/attendance/corrections/${item.id}`
    );

    selectedDetail.value =
      response.data.data ??
      response.data ??
      item;
  } catch (error: any) {
    console.error(
      "Gagal mengambil detail:",
      error
    );

    /*
     * Kalau detail gagal, tetap tampilkan
     * data dari tabel.
     */
    selectedDetail.value = item;
  } finally {
    detailLoading.value = false;
  }
}

/* =========================================================
 * DELETE
 * ========================================================= */

function openDelete(item: any) {
  if (item.approval_status !== "pending") {
    return;
  }

  selectedDelete.value = item;
  showDeleteModal.value = true;
}

async function confirmDelete() {
  if (!selectedDelete.value) {
    return;
  }

  deleteLoading.value = true;

  try {
    await api.delete(
      `/attendance/corrections/${selectedDelete.value.id}`
    );

    showDeleteModal.value = false;
    selectedDelete.value = null;

    /*
     * Kalau halaman terakhir hanya tersisa 1 data,
     * kembali ke halaman sebelumnya.
     */
    let page = currentPage.value;

    if (
      data.value.length === 1 &&
      currentPage.value > 1
    ) {
      page--;
    }

    await loadData(page);

    alert("Pengajuan berhasil dihapus.");
  } catch (error: any) {
    console.error(
      "Gagal menghapus:",
      error
    );

    alert(
      error.response?.data?.message ??
        "Gagal menghapus pengajuan."
    );
  } finally {
    deleteLoading.value = false;
  }
}

/* =========================================================
 * APPROVE
 * ========================================================= */

async function approve(item: any) {
  if (
    !item ||
    !item.id ||
    item.approval_status !== "pending"
  ) {
    return;
  }

  const employeeName =
    item.employee?.name ??
    "karyawan";

  const confirmed = window.confirm(
    `Setujui koreksi absensi ${employeeName}?\n\n` +
      `Tanggal: ${formatDate(
        item.attendance_date
      )}\n` +
      `Jenis: ${correctionTypeLabel(
        item.correction_type
      )}`
  );

  if (!confirmed) {
    return;
  }

  approveLoadingId.value = item.id;

  try {
    /*
     * Endpoint:
     * POST /api/attendance/corrections/{id}/approve
     */
    const response = await api.post(
      `/attendance/corrections/${item.id}/approve`
    );

    console.log(
      "RESPON APPROVE:",
      response.data
    );

    /*
     * Update object yang sedang tampil
     * terlebih dahulu supaya UI langsung berubah.
     */
    const index = data.value.findIndex(
      (row) => row.id === item.id
    );

    if (index !== -1) {
      data.value[index] = {
        ...data.value[index],

        approval_status:
          response.data?.data
            ?.approval_status ??
          response.data?.approval_status ??
          "approved",

        approved_at:
          response.data?.data
            ?.approved_at ??
          response.data?.approved_at ??
          new Date().toISOString(),
      };
    }

    /*
     * Update detail kalau modal sedang terbuka
     * untuk data yang sama.
     */
    if (
      selectedDetail.value?.id === item.id
    ) {
      selectedDetail.value = {
        ...selectedDetail.value,

        approval_status: "approved",

        approved_at:
          response.data?.data
            ?.approved_at ??
          response.data?.approved_at ??
          new Date().toISOString(),
      };
    }

    /*
     * Ambil ulang data dari database.
     * Ini penting agar status yang ditampilkan
     * benar-benar berasal dari server.
     */
    await loadData(currentPage.value);

    alert(
      "Koreksi absensi berhasil disetujui.\n\n" +
        "Data sudah masuk ke Data Absensi."
    );
  } catch (error: any) {
    console.error(
      "APPROVE ERROR:",
      error
    );

    console.error(
      "RESPONSE:",
      error.response?.data
    );

    alert(
      error.response?.data?.message ??
        error.response?.data?.error ??
        "Gagal menyetujui koreksi absensi."
    );
  } finally {
    approveLoadingId.value = null;
  }
}

/* =========================================================
 * REJECT
 * ========================================================= */

function openReject(item: any) {
  if (
    !item ||
    item.approval_status !== "pending"
  ) {
    return;
  }

  selectedReject.value = item;
  rejectionReason.value = "";
  showRejectModal.value = true;
}

async function reject() {
  if (!selectedReject.value) {
    return;
  }

  const reason =
    rejectionReason.value.trim();

  if (!reason) {
    alert(
      "Alasan penolakan wajib diisi."
    );
    return;
  }

  rejectLoading.value = true;

  try {
    const response = await api.post(
      `/attendance/corrections/${selectedReject.value.id}/reject`,
      {
        rejection_reason: reason,
      }
    );

    console.log(
      "RESPON REJECT:",
      response.data
    );

    /*
     * Update UI langsung.
     */
    const index = data.value.findIndex(
      (row) =>
        row.id ===
        selectedReject.value.id
    );

    if (index !== -1) {
      data.value[index] = {
        ...data.value[index],

        approval_status:
          response.data?.data
            ?.approval_status ??
          response.data?.approval_status ??
          "rejected",

        rejection_reason:
          response.data?.data
            ?.rejection_reason ??
          response.data?.rejection_reason ??
          reason,
      };
    }

    if (
      selectedDetail.value?.id ===
      selectedReject.value.id
    ) {
      selectedDetail.value = {
        ...selectedDetail.value,

        approval_status: "rejected",

        rejection_reason:
          response.data?.data
            ?.rejection_reason ??
          response.data?.rejection_reason ??
          reason,
      };
    }

    showRejectModal.value = false;
    selectedReject.value = null;

    /*
     * Ambil ulang data database.
     */
    await loadData(currentPage.value);

    alert(
      "Pengajuan koreksi berhasil ditolak."
    );
  } catch (error: any) {
    console.error(
      "REJECT ERROR:",
      error
    );

    console.error(
      "RESPONSE:",
      error.response?.data
    );

    alert(
      error.response?.data?.message ??
        error.response?.data?.error ??
        "Gagal menolak koreksi."
    );
  } finally {
    rejectLoading.value = false;
  }
}

/* =========================================================
 * MOUNT
 * ========================================================= */

onMounted(() => {
  loadData(1);
});
</script>

<template>
  <div class="space-y-6">

    <!-- =====================================================
         HEADER
    ====================================================== -->

    <div
      class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <div class="flex items-center gap-3">

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"
          >
            <ClipboardCheck :size="22" />
          </div>

          <div>
            <h1
              class="text-xl font-bold text-slate-800"
            >
              Koreksi Absensi
            </h1>

            <p
              class="mt-1 text-sm text-slate-500"
            >
              Pengajuan input manual dan perubahan
              absensi karyawan.
            </p>
          </div>

        </div>
      </div>

      <BaseButton
        variant="primary"
        @click="goCreate"
      >
        <Plus :size="17" />
        Input Absensi Manual
      </BaseButton>
    </div>

    <!-- =====================================================
         STATS
    ====================================================== -->

    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <p
          class="text-xs font-medium text-slate-500"
        >
          Total Pengajuan
        </p>

        <p
          class="mt-2 text-2xl font-bold text-slate-800"
        >
          {{ stats.total }}
        </p>
      </div>

      <div
        class="rounded-xl border border-amber-200 bg-amber-50 p-5"
      >
        <p
          class="text-xs font-medium text-amber-700"
        >
          Menunggu
        </p>

        <p
          class="mt-2 text-2xl font-bold text-amber-800"
        >
          {{ stats.pending }}
        </p>
      </div>

      <div
        class="rounded-xl border border-emerald-200 bg-emerald-50 p-5"
      >
        <p
          class="text-xs font-medium text-emerald-700"
        >
          Disetujui
        </p>

        <p
          class="mt-2 text-2xl font-bold text-emerald-800"
        >
          {{ stats.approved }}
        </p>
      </div>

      <div
        class="rounded-xl border border-red-200 bg-red-50 p-5"
      >
        <p
          class="text-xs font-medium text-red-700"
        >
          Ditolak
        </p>

        <p
          class="mt-2 text-2xl font-bold text-red-800"
        >
          {{ stats.rejected }}
        </p>
      </div>

    </div>

    <!-- =====================================================
         FILTER
    ====================================================== -->

    <div
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5"
      >

        <div class="relative">

          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari karyawan..."
            class="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            @keyup.enter="loadData(1)"
          />

        </div>

        <select
          v-model="approvalStatus"
          class="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
          @change="loadData(1)"
        >
          <option value="">
            Semua Persetujuan
          </option>

          <option value="pending">
            Menunggu
          </option>

          <option value="approved">
            Disetujui
          </option>

          <option value="rejected">
            Ditolak
          </option>
        </select>

        <select
          v-model="correctionType"
          class="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
          @change="loadData(1)"
        >
          <option value="">
            Semua Jenis
          </option>

          <option value="manual">
            Input Absensi Manual
          </option>

          <option value="check_in">
            Koreksi Check-In
          </option>

          <option value="check_out">
            Koreksi Check-Out
          </option>

          <option value="change">
            Perubahan Absensi
          </option>
        </select>

        <input
          v-model="date"
          type="date"
          class="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
          @change="loadData(1)"
        />

        <div class="flex gap-2">

          <BaseButton
            variant="primary"
            class="flex-1"
            :disabled="loading"
            @click="loadData(1)"
          >
            <Search :size="16" />
            Cari
          </BaseButton>

          <BaseActionButton
            title="Reset filter"
            :disabled="loading"
            @click="resetFilter"
          >
            <RefreshCw :size="16" />
          </BaseActionButton>

        </div>

      </div>
    </div>

    <!-- =====================================================
         TABLE
    ====================================================== -->

    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <div
        class="flex items-center justify-between border-b border-slate-100 px-5 py-4"
      >
        <div>

          <h2
            class="font-semibold text-slate-800"
          >
            Pengajuan Koreksi
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Pengajuan yang disetujui akan masuk
            ke Data Absensi.
          </p>

        </div>
      </div>

      <div class="overflow-x-auto">

        <table
          class="w-full min-w-[1150px] text-left"
        >

          <thead class="bg-slate-50">

            <tr
              class="border-b border-slate-200 text-xs font-semibold text-slate-500"
            >

              <th class="px-5 py-3">
                Karyawan
              </th>

              <th class="px-5 py-3">
                Tanggal
              </th>

              <th class="px-5 py-3">
                Jenis
              </th>

              <th class="px-5 py-3">
                Check In
              </th>

              <th class="px-5 py-3">
                Check Out
              </th>

              <th class="px-5 py-3">
                Status
              </th>

              <th class="px-5 py-3">
                Persetujuan
              </th>

              <th
                class="px-5 py-3 text-right"
              >
                Aksi
              </th>

            </tr>

          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >

            <!-- LOADING -->

            <tr v-if="loading">

              <td
                colspan="8"
                class="px-5 py-12 text-center text-sm text-slate-500"
              >

                <div
                  class="flex items-center justify-center gap-3"
                >

                  <span
                    class="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600"
                  />

                  Memuat data...

                </div>

              </td>

            </tr>

            <!-- EMPTY -->

            <tr
              v-else-if="data.length === 0"
            >

              <td
                colspan="8"
                class="px-5 py-12 text-center"
              >

                <p
                  class="text-sm font-medium text-slate-600"
                >
                  Belum ada pengajuan koreksi.
                </p>

                <p
                  class="mt-1 text-xs text-slate-400"
                >
                  Gunakan tombol Input Absensi Manual
                  untuk membuat pengajuan.
                </p>

              </td>

            </tr>

            <!-- DATA -->

            <tr
              v-for="item in data"
              v-else
              :key="item.id"
              class="transition hover:bg-slate-50"
            >

              <!-- EMPLOYEE -->

              <td class="px-5 py-4">

                <div>

                  <p
                    class="font-semibold text-slate-800"
                  >
                    {{
                      item.employee?.name ??
                      "-"
                    }}
                  </p>

                  <p
                    class="mt-1 text-xs text-slate-500"
                  >
                    {{
                      item.employee
                        ?.employee_number ??
                      "-"
                    }}
                  </p>

                  <p
                    class="mt-1 text-xs text-slate-400"
                  >
                    {{
                      item.employee?.branch?.name ??
                      item.employee?.area?.name ??
                      "-"
                    }}
                  </p>

                </div>

              </td>

              <!-- DATE -->

              <td
                class="px-5 py-4 text-sm text-slate-600"
              >
                {{
                  formatDate(
                    item.attendance_date
                  )
                }}
              </td>

              <!-- TYPE -->

              <td class="px-5 py-4">

                <span
                  class="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                >
                  {{
                    correctionTypeLabel(
                      item.correction_type
                    )
                  }}
                </span>

              </td>

              <!-- CHECK IN -->

              <td
                class="px-5 py-4 text-sm text-slate-600"
              >
                {{
                  item.check_in_at
                    ? formatDateTime(
                        item.check_in_at
                      )
                    : "-"
                }}
              </td>

              <!-- CHECK OUT -->

              <td
                class="px-5 py-4 text-sm text-slate-600"
              >
                {{
                  item.check_out_at
                    ? formatDateTime(
                        item.check_out_at
                      )
                    : "-"
                }}
              </td>

              <!-- STATUS -->

              <td class="px-5 py-4">

                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-xs font-medium"
                  :class="
                    statusClass(
                      item.status
                    )
                  "
                >
                  {{
                    statusLabel(
                      item.status
                    )
                  }}
                </span>

              </td>

              <!-- APPROVAL -->

              <td class="px-5 py-4">

                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-xs font-medium"
                  :class="
                    approvalClass(
                      item.approval_status
                    )
                  "
                >
                  {{
                    approvalLabel(
                      item.approval_status
                    )
                  }}
                </span>

              </td>

              <!-- ACTION -->

              <td class="px-5 py-4">

                <div
                  class="flex justify-end gap-2"
                >

                  <!-- DETAIL -->

                  <BaseActionButton
                    title="Lihat detail"
                    @click="openDetail(item)"
                  >
                    <Eye :size="16" />
                  </BaseActionButton>

                  <!-- EDIT -->

                  <BaseActionButton
                    v-if="
                      item.approval_status ===
                      'pending'
                    "
                    variant="primary"
                    title="Edit"
                    @click="goEdit(item)"
                  >
                    <Pencil :size="16" />
                  </BaseActionButton>

                  <!-- APPROVE -->

                  <BaseActionButton
                    v-if="
                      item.approval_status ===
                      'pending'
                    "
                    variant="success"
                    title="Setujui"
                    :disabled="
                      approveLoadingId ===
                      item.id
                    "
                    @click="approve(item)"
                  >

                    <span
                      v-if="
                        approveLoadingId ===
                        item.id
                      "
                      class="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent"
                    />

                    <Check
                      v-else
                      :size="16"
                    />

                  </BaseActionButton>

                  <!-- REJECT -->

                  <BaseActionButton
                    v-if="
                      item.approval_status ===
                      'pending'
                    "
                    variant="danger"
                    title="Tolak"
                    :disabled="
                      rejectLoading
                    "
                    @click="openReject(item)"
                  >
                    <X :size="16" />
                  </BaseActionButton>

                  <!-- DELETE -->

                  <BaseActionButton
                    v-if="
                      item.approval_status ===
                      'pending'
                    "
                    variant="danger"
                    title="Hapus"
                    :disabled="
                      deleteLoading
                    "
                    @click="openDelete(item)"
                  >
                    <Trash2 :size="16" />
                  </BaseActionButton>

                </div>

              </td>

            </tr>

          </tbody>

        </table>

      </div>

      <!-- PAGINATION -->

      <div
        v-if="lastPage > 1"
        class="flex items-center justify-between border-t border-slate-100 px-5 py-4"
      >

        <p class="text-xs text-slate-500">
          Halaman {{ currentPage }}
          dari {{ lastPage }}
        </p>

        <div class="flex gap-2">

          <BaseButton
            variant="outline"
            :disabled="
              loading ||
              currentPage <= 1
            "
            @click="
              loadData(currentPage - 1)
            "
          >
            Sebelumnya
          </BaseButton>

          <BaseButton
            variant="outline"
            :disabled="
              loading ||
              currentPage >= lastPage
            "
            @click="
              loadData(currentPage + 1)
            "
          >
            Berikutnya
          </BaseButton>

        </div>

      </div>

    </div>

    <!-- =====================================================
         DETAIL MODAL
    ====================================================== -->

    <div
      v-if="
        showDetailModal &&
        selectedDetail
      "
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="
        showDetailModal = false
      "
    >

      <div
        class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
      >

        <!-- HEADER -->

        <div
          class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
        >

          <div>

            <h2
              class="text-lg font-semibold text-slate-800"
            >
              Detail Koreksi Absensi
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Informasi pengajuan dan status
              persetujuan.
            </p>

          </div>

          <button
            type="button"
            class="text-slate-400 hover:text-slate-700"
            @click="
              showDetailModal = false
            "
          >
            <X :size="20" />
          </button>

        </div>

        <!-- BODY -->

        <div
          class="space-y-5 px-6 py-6"
        >

          <div
            v-if="detailLoading"
            class="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700"
          >
            Memuat detail terbaru...
          </div>

          <!-- EMPLOYEE -->

          <div
            class="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >

            <div>

              <p
                class="text-xs text-slate-400"
              >
                Karyawan
              </p>

              <p
                class="mt-1 font-semibold text-slate-800"
              >
                {{
                  selectedDetail.employee
                    ?.name ??
                  "-"
                }}
              </p>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                {{
                  selectedDetail.employee
                    ?.employee_number ??
                  "-"
                }}
              </p>

            </div>

            <div>

              <p
                class="text-xs text-slate-400"
              >
                Penempatan
              </p>

              <p
                class="mt-1 text-sm font-medium text-slate-700"
              >
                {{
                  selectedDetail.employee
                    ?.position?.name ??
                  "-"
                }}
              </p>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                {{
                  selectedDetail.employee
                    ?.area?.name ??
                  "-"
                }}

                /

                {{
                  selectedDetail.employee
                    ?.branch?.name ??
                  "-"
                }}
              </p>

            </div>

            <div>

              <p
                class="text-xs text-slate-400"
              >
                Tanggal
              </p>

              <p
                class="mt-1 text-sm font-medium text-slate-700"
              >
                {{
                  formatDate(
                    selectedDetail.attendance_date
                  )
                }}
              </p>

            </div>

            <div>

              <p
                class="text-xs text-slate-400"
              >
                Jenis Koreksi
              </p>

              <p
                class="mt-1 text-sm font-medium text-slate-700"
              >
                {{
                  correctionTypeLabel(
                    selectedDetail.correction_type
                  )
                }}
              </p>

            </div>

            <div>

              <p
                class="text-xs text-slate-400"
              >
                Check In
              </p>

              <p
                class="mt-1 text-sm font-medium text-slate-700"
              >
                {{
                  formatDateTime(
                    selectedDetail.check_in_at
                  )
                }}
              </p>

            </div>

            <div>

              <p
                class="text-xs text-slate-400"
              >
                Check Out
              </p>

              <p
                class="mt-1 text-sm font-medium text-slate-700"
              >
                {{
                  formatDateTime(
                    selectedDetail.check_out_at
                  )
                }}
              </p>

            </div>

          </div>

          <!-- ATTENDANCE STATUS -->

          <div>

            <p
              class="text-xs text-slate-400"
            >
              Status Absensi
            </p>

            <span
              class="mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium"
              :class="
                statusClass(
                  selectedDetail.status
                )
              "
            >
              {{
                statusLabel(
                  selectedDetail.status
                )
              }}
            </span>

          </div>

          <!-- REASON -->

          <div>

            <p
              class="text-xs text-slate-400"
            >
              Alasan / Keterangan
            </p>

            <div
              class="mt-2 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700"
            >
              {{
                selectedDetail.reason ??
                "-"
              }}
            </div>

          </div>

          <!-- REJECTION -->

          <div
            v-if="
              selectedDetail.rejection_reason
            "
          >

            <p
              class="text-xs text-red-500"
            >
              Alasan Penolakan
            </p>

            <div
              class="mt-2 rounded-lg border border-red-100 bg-red-50 p-4 text-sm leading-6 text-red-700"
            >
              {{
                selectedDetail.rejection_reason
              }}
            </div>

          </div>

          <!-- APPROVAL STATUS -->

          <div>

            <p
              class="text-xs text-slate-400"
            >
              Status Persetujuan
            </p>

            <span
              class="mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium"
              :class="
                approvalClass(
                  selectedDetail.approval_status
                )
              "
            >
              {{
                approvalLabel(
                  selectedDetail.approval_status
                )
              }}
            </span>

          </div>

          <!-- APPROVAL DATE -->

          <div
            v-if="
              selectedDetail.approved_at
            "
          >

            <p
              class="text-xs text-slate-400"
            >
              Waktu Persetujuan
            </p>

            <p
              class="mt-1 text-sm text-slate-700"
            >
              {{
                formatDateTime(
                  selectedDetail.approved_at
                )
              }}
            </p>

          </div>

        </div>

        <!-- FOOTER -->

        <div
          class="flex justify-end gap-2 border-t border-slate-100 px-6 py-4"
        >

          <BaseButton
            v-if="
              selectedDetail.approval_status ===
              'pending'
            "
            variant="danger"
            :disabled="rejectLoading"
            @click="
              openReject(selectedDetail)
            "
          >
            <X :size="16" />
            Tolak
          </BaseButton>

          <BaseButton
            v-if="
              selectedDetail.approval_status ===
              'pending'
            "
            variant="primary"
            :disabled="
              approveLoadingId ===
              selectedDetail.id
            "
            @click="
              approve(selectedDetail)
            "
          >

            <span
              v-if="
                approveLoadingId ===
                selectedDetail.id
              "
              class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            />

            <Check
              v-else
              :size="16"
            />

            {{
              approveLoadingId ===
              selectedDetail.id
                ? "Menyetujui..."
                : "Setujui"
            }}

          </BaseButton>

          <BaseButton
            variant="secondary"
            @click="
              showDetailModal = false
            "
          >
            Tutup
          </BaseButton>

        </div>

      </div>

    </div>

    <!-- =====================================================
         REJECT MODAL
    ====================================================== -->

    <div
      v-if="showRejectModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="
        !rejectLoading &&
        (showRejectModal = false)
      "
    >

      <div
        class="w-full max-w-md rounded-xl bg-white shadow-xl"
      >

        <div
          class="border-b border-slate-100 px-6 py-5"
        >

          <h2
            class="text-lg font-semibold text-slate-800"
          >
            Tolak Koreksi Absensi
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Berikan alasan penolakan.
          </p>

        </div>

        <div class="px-6 py-5">

          <textarea
            v-model="rejectionReason"
            rows="4"
            :disabled="rejectLoading"
            placeholder="Contoh: Bukti pendukung tidak sesuai..."
            class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 disabled:bg-slate-50"
          />

        </div>

        <div
          class="flex justify-end gap-2 border-t border-slate-100 px-6 py-4"
        >

          <BaseButton
            variant="secondary"
            :disabled="rejectLoading"
            @click="
              showRejectModal = false
            "
          >
            Batal
          </BaseButton>

          <BaseButton
            variant="danger"
            :loading="rejectLoading"
            :disabled="
              !rejectionReason.trim()
            "
            @click="reject"
          >
            <X :size="16" />
            {{
              rejectLoading
                ? "Menolak..."
                : "Tolak Pengajuan"
            }}
          </BaseButton>

        </div>

      </div>

    </div>

    <!-- =====================================================
         DELETE MODAL
    ====================================================== -->

    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Pengajuan Koreksi"
      description="Apakah Anda yakin ingin menghapus pengajuan koreksi absensi ini?"
      :item-name="
        selectedDelete?.employee?.name ??
        ''
      "
      :item-code="
        selectedDelete
          ? formatDate(
              selectedDelete.attendance_date
            )
          : ''
      "
      :loading="deleteLoading"
      @close="
        showDeleteModal = false
      "
      @confirm="confirmDelete"
    />

  </div>
</template>
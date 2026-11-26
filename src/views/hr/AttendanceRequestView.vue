<script setup lang="ts">
import { onMounted, ref, computed } from "vue";
import {
  FileText,
  Search,
  RefreshCw,
  Eye,
  Check,
  XCircle,
  Plus,
  Upload,
  X,
  Send,
  CalendarDays,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";

interface Employee {
  id: number;
  name: string;
  employee_number: string;
}

const data = ref<any[]>([]);
const loading = ref(false);

const search = ref("");
const approvalStatus = ref("");
const requestType = ref("");
const startDate = ref("");
const endDate = ref("");

const total = ref(0);
const pending = ref(0);
const approved = ref(0);
const rejected = ref(0);

const showDetail = ref(false);
const selectedItem = ref<any>(null);

/* =========================================================
 * MANUAL REQUEST
 * ========================================================= */

const showManualModal = ref(false);
const savingManual = ref(false);
const loadingEmployees = ref(false);

const employees = ref<Employee[]>([]);

const manualForm = ref({
  employee_id: "",
  attendance_date: "",
  request_type: "",
  reason: "",
});

const manualAttachment = ref<File | null>(null);
const manualDoctorNote = ref<File | null>(null);

const manualAttachmentInput = ref<HTMLInputElement | null>(null);
const manualDoctorNoteInput = ref<HTMLInputElement | null>(null);

const manualError = ref("");
const manualSuccess = ref("");

const isManualSick = computed(() => {
  return manualForm.value.request_type === "sick";
});

/* =========================================================
 * LABEL
 * ========================================================= */

function requestTypeLabel(value: string) {
  const labels: Record<string, string> = {
    izin: "Izin",
    sick: "Sakit",
    wfh: "WFH",
    dinas: "Dinas",
    cuti: "Cuti",
  };

  return labels[value] ?? value;
}

function requestTypeClass(value: string) {
  const classes: Record<string, string> = {
    izin: "bg-blue-50 text-blue-700 border-blue-100",
    sick: "bg-red-50 text-red-700 border-red-100",
    wfh: "bg-cyan-50 text-cyan-700 border-cyan-100",
    dinas: "bg-indigo-50 text-indigo-700 border-indigo-100",
    cuti: "bg-sky-50 text-sky-700 border-sky-100",
  };

  return (
    classes[value] ??
    "bg-slate-50 text-slate-700"
  );
}

function approvalLabel(value: string) {
  const labels: Record<string, string> = {
    pending: "Menunggu",
    approved: "Disetujui",
    rejected: "Ditolak",
  };

  return labels[value] ?? value;
}

function approvalClass(value: string) {
  const classes: Record<string, string> = {
    pending:
      "bg-amber-50 text-amber-700 border border-amber-100",

    approved:
      "bg-emerald-50 text-emerald-700 border border-emerald-100",

    rejected:
      "bg-red-50 text-red-700 border border-red-100",
  };

  return (
    classes[value] ??
    "bg-slate-50 text-slate-600"
  );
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

/* =========================================================
 * LOAD DATA
 * ========================================================= */

async function loadData() {
  loading.value = true;

  try {
    const response = await api.get(
      "/attendance/requests",
      {
        params: {
          search:
            search.value || undefined,

          approval_status:
            approvalStatus.value || undefined,

          request_type:
            requestType.value || undefined,

          start_date:
            startDate.value || undefined,

          end_date:
            endDate.value || undefined,

          per_page: 20,
        },
      }
    );

    data.value = response.data.data ?? [];
    total.value = response.data.total ?? 0;

    pending.value = data.value.filter(
      (item) =>
        item.approval_status === "pending"
    ).length;

    approved.value = data.value.filter(
      (item) =>
        item.approval_status === "approved"
    ).length;

    rejected.value = data.value.filter(
      (item) =>
        item.approval_status === "rejected"
    ).length;
  } catch (error: any) {
    console.error(error);

    alert(
      error?.response?.data?.message ??
        "Gagal memuat pengajuan absensi."
    );
  } finally {
    loading.value = false;
  }
}

/* =========================================================
 * DETAIL
 * ========================================================= */

function openDetail(item: any) {
  selectedItem.value = item;
  showDetail.value = true;
}

function closeDetail() {
  selectedItem.value = null;
  showDetail.value = false;
}

/* =========================================================
 * APPROVE
 * ========================================================= */

async function approveItem(item: any) {
  if (
    !confirm(
      `Setujui pengajuan ${requestTypeLabel(
        item.request_type
      )} dari ${item.employee?.name}?`
    )
  ) {
    return;
  }

  try {
    await api.post(
      `/attendance/requests/${item.id}/approve`
    );

    alert(
      "Pengajuan berhasil disetujui."
    );

    await loadData();
  } catch (error: any) {
    alert(
      error?.response?.data?.message ??
        "Gagal menyetujui pengajuan."
    );
  }
}

/* =========================================================
 * REJECT
 * ========================================================= */

async function rejectItem(item: any) {
  const reason = prompt(
    "Masukkan alasan penolakan:"
  );

  if (
    !reason ||
    reason.trim().length < 3
  ) {
    return;
  }

  try {
    await api.post(
      `/attendance/requests/${item.id}/reject`,
      {
        rejection_reason:
          reason.trim(),
      }
    );

    alert(
      "Pengajuan berhasil ditolak."
    );

    await loadData();
  } catch (error: any) {
    alert(
      error?.response?.data?.message ??
        "Gagal menolak pengajuan."
    );
  }
}

/* =========================================================
 * FILTER
 * ========================================================= */

function resetFilter() {
  search.value = "";
  approvalStatus.value = "";
  requestType.value = "";
  startDate.value = "";
  endDate.value = "";

  loadData();
}

/* =========================================================
 * LOAD EMPLOYEES
 * ========================================================= */

async function loadEmployees() {
  loadingEmployees.value = true;
  manualError.value = "";

  try {
    const response = await api.get("/employees", {
      params: {
        employment_status: "active",
        per_page: 1000,
      },
    });

    console.log("DATA EMPLOYEES:", response.data);

    // Laravel pagination biasanya:
    // response.data.data = array employee
    //
    // Tapi kalau controller mengembalikan:
    // response.data = array employee
    // juga kita handle.

    let employeeData: any[] = [];

    if (Array.isArray(response.data)) {
      employeeData = response.data;
    } else if (
      Array.isArray(response.data?.data)
    ) {
      employeeData = response.data.data;
    } else if (
      Array.isArray(response.data?.data?.data)
    ) {
      employeeData =
        response.data.data.data;
    }

    employees.value = employeeData;

    if (employees.value.length === 0) {
      manualError.value =
        "Data karyawan aktif tidak ditemukan.";
    }
  } catch (error: any) {
    console.error(
      "ERROR LOAD EMPLOYEES:",
      error
    );

    console.error(
      "RESPONSE:",
      error?.response?.data
    );

    manualError.value =
      error?.response?.data?.message ??
      "Gagal memuat data karyawan.";
  } finally {
    // PENTING:
    // harus selalu false walaupun API error
    loadingEmployees.value = false;
  }
}

/* =========================================================
 * OPEN MANUAL MODAL
 * ========================================================= */

function openManualModal() {
  manualError.value = "";
  manualSuccess.value = "";

  manualForm.value = {
    employee_id: "",
    attendance_date:
      new Date()
        .toISOString()
        .split("T")[0],
    request_type: "",
    reason: "",
  };

  manualAttachment.value = null;
  manualDoctorNote.value = null;

  if (manualAttachmentInput.value) {
    manualAttachmentInput.value.value = "";
  }

  if (manualDoctorNoteInput.value) {
    manualDoctorNoteInput.value.value = "";
  }

  showManualModal.value = true;

  if (employees.value.length === 0) {
    loadEmployees();
  }
}

function closeManualModal() {
  if (savingManual.value) {
    return;
  }

  showManualModal.value = false;
  manualError.value = "";
  manualSuccess.value = "";
}

/* =========================================================
 * FILE HANDLER
 * ========================================================= */

function handleManualAttachmentChange(
  event: Event
) {
  const target =
    event.target as HTMLInputElement;

  if (
    !target.files ||
    !target.files[0]
  ) {
    manualAttachment.value = null;
    return;
  }

  const file = target.files[0];

  if (
    file.size > 5 * 1024 * 1024
  ) {
    manualError.value =
      "Ukuran lampiran maksimal 5 MB.";

    target.value = "";
    manualAttachment.value = null;

    return;
  }

  manualError.value = "";
  manualAttachment.value = file;
}

function handleManualDoctorNoteChange(
  event: Event
) {
  const target =
    event.target as HTMLInputElement;

  if (
    !target.files ||
    !target.files[0]
  ) {
    manualDoctorNote.value = null;
    return;
  }

  const file = target.files[0];

  if (
    file.size > 5 * 1024 * 1024
  ) {
    manualError.value =
      "Ukuran surat dokter maksimal 5 MB.";

    target.value = "";
    manualDoctorNote.value = null;

    return;
  }

  manualError.value = "";
  manualDoctorNote.value = file;
}

function removeManualAttachment() {
  manualAttachment.value = null;

  if (manualAttachmentInput.value) {
    manualAttachmentInput.value.value =
      "";
  }
}

function removeManualDoctorNote() {
  manualDoctorNote.value = null;

  if (manualDoctorNoteInput.value) {
    manualDoctorNoteInput.value.value =
      "";
  }
}

/* =========================================================
 * SUBMIT MANUAL REQUEST
 * ========================================================= */

function validateManualForm() {
  manualError.value = "";

  if (!manualForm.value.employee_id) {
    manualError.value =
      "Karyawan wajib dipilih.";

    return false;
  }

  if (
    !manualForm.value.attendance_date
  ) {
    manualError.value =
      "Tanggal absensi wajib diisi.";

    return false;
  }

  if (!manualForm.value.request_type) {
    manualError.value =
      "Jenis pengajuan wajib dipilih.";

    return false;
  }

  if (
    !manualForm.value.reason.trim()
  ) {
    manualError.value =
      "Alasan pengajuan wajib diisi.";

    return false;
  }

  if (
    manualForm.value.reason.trim()
      .length < 3
  ) {
    manualError.value =
      "Alasan minimal 3 karakter.";

    return false;
  }

  return true;
}

async function submitManualRequest() {
  if (!validateManualForm()) {
    return;
  }

  savingManual.value = true;
  manualError.value = "";
  manualSuccess.value = "";

  try {
    const formData = new FormData();

    formData.append(
      "employee_id",
      manualForm.value.employee_id
    );

    formData.append(
      "attendance_date",
      manualForm.value.attendance_date
    );

    formData.append(
      "request_type",
      manualForm.value.request_type
    );

    formData.append(
      "reason",
      manualForm.value.reason.trim()
    );

    if (manualAttachment.value) {
      formData.append(
        "attachment",
        manualAttachment.value
      );
    }

    /*
     * Surat dokter hanya dikirim
     * untuk pengajuan sakit.
     */
    if (
      manualForm.value.request_type ===
        "sick" &&
      manualDoctorNote.value
    ) {
      formData.append(
        "doctor_note",
        manualDoctorNote.value
      );
    }

    const response = await api.post(
      "/attendance/requests",
      formData,
      {
        headers: {
          "Content-Type":
            "multipart/form-data",
        },
      }
    );

    manualSuccess.value =
      response.data?.message ??
      "Pengajuan manual berhasil dibuat.";

    await loadData();

    setTimeout(() => {
      showManualModal.value = false;
      manualSuccess.value = "";
    }, 700);
  } catch (error: any) {
    console.error(error);

    const errors =
      error?.response?.data?.errors;

    if (errors) {
      const firstError =
        Object.values(errors)[0];

      manualError.value =
        Array.isArray(firstError)
          ? String(firstError[0])
          : String(firstError);
    } else {
      manualError.value =
        error?.response?.data?.message ??
        "Gagal membuat pengajuan manual.";
    }
  } finally {
    savingManual.value = false;
  }
}

/* =========================================================
 * INIT
 * ========================================================= */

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
        <h1
          class="flex items-center gap-2 text-2xl font-bold text-slate-800"
        >
          <FileText :size="23" />
          Pengajuan Absensi
        </h1>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          Kelola dan verifikasi pengajuan absensi karyawan.
        </p>
      </div>

      <div class="flex items-center gap-2">

        <!-- TAMBAH MANUAL -->
        <BaseButton
          @click="openManualModal"
        >
          <Plus :size="16" />
          Tambah Manual
        </BaseButton>

        <!-- REFRESH -->
        <BaseButton
          variant="secondary"
          :loading="loading"
          @click="loadData"
        >
          <RefreshCw :size="16" />
          Refresh
        </BaseButton>

      </div>
    </div>

    <!-- STAT -->
    <div
      class="grid grid-cols-1 gap-4 md:grid-cols-4"
    >

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <p
          class="text-xs font-medium text-slate-500"
        >
          TOTAL PENGAJUAN
        </p>

        <p
          class="mt-2 text-2xl font-bold text-slate-800"
        >
          {{ total }}
        </p>
      </div>

      <div
        class="rounded-xl border border-amber-200 bg-white p-5 shadow-sm"
      >
        <p
          class="text-xs font-medium text-amber-600"
        >
          MENUNGGU
        </p>

        <p
          class="mt-2 text-2xl font-bold text-slate-800"
        >
          {{ pending }}
        </p>
      </div>

      <div
        class="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm"
      >
        <p
          class="text-xs font-medium text-emerald-600"
        >
          DISETUJUI
        </p>

        <p
          class="mt-2 text-2xl font-bold text-slate-800"
        >
          {{ approved }}
        </p>
      </div>

      <div
        class="rounded-xl border border-red-200 bg-white p-5 shadow-sm"
      >
        <p
          class="text-xs font-medium text-red-600"
        >
          DITOLAK
        </p>

        <p
          class="mt-2 text-2xl font-bold text-slate-800"
        >
          {{ rejected }}
        </p>
      </div>

    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >

      <div
        class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5"
      >

        <!-- SEARCH -->
        <div>
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Cari Karyawan
          </label>

          <div class="relative">
            <Search
              :size="16"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="search"
              type="text"
              placeholder="Nama / kode karyawan..."
              class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
              @keyup.enter="loadData"
            />
          </div>
        </div>

        <!-- REQUEST TYPE -->
        <div>
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Jenis Pengajuan
          </label>

          <select
            v-model="requestType"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">
              Semua Jenis
            </option>

            <option value="izin">
              Izin
            </option>

            <option value="sick">
              Sakit
            </option>

            <option value="wfh">
              WFH
            </option>

            <option value="dinas">
              Dinas
            </option>

            <option value="cuti">
              Cuti
            </option>
          </select>
        </div>

        <!-- STATUS -->
        <div>
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Status
          </label>

          <select
            v-model="approvalStatus"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">
              Semua Status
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
        </div>

        <!-- START DATE -->
        <div>
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Dari Tanggal
          </label>

          <input
            v-model="startDate"
            type="date"
            class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <!-- END DATE -->
        <div>
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Sampai Tanggal
          </label>

          <input
            v-model="endDate"
            type="date"
            class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

      </div>

      <div
        class="mt-4 flex justify-end gap-2"
      >
        <BaseButton
          variant="secondary"
          @click="resetFilter"
        >
          Reset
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

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <div
        class="border-b border-slate-100 px-5 py-4"
      >
        <h2
          class="font-semibold text-slate-800"
        >
          Daftar Pengajuan
        </h2>

        <p
          class="mt-1 text-xs text-slate-500"
        >
          Menampilkan
          {{ data.length }}
          pengajuan.
        </p>
      </div>

      <div class="overflow-x-auto">

        <table
          class="min-w-[1000px] w-full text-sm"
        >

          <thead
            class="bg-slate-50 text-xs text-slate-500"
          >
            <tr>

              <th
                class="px-4 py-3 text-left"
              >
                KARYAWAN
              </th>

              <th
                class="px-4 py-3 text-left"
              >
                TANGGAL
              </th>

              <th
                class="px-4 py-3 text-left"
              >
                JENIS
              </th>

              <th
                class="px-4 py-3 text-left"
              >
                KETERANGAN
              </th>

              <th
                class="px-4 py-3 text-center"
              >
                PERSETUJUAN
              </th>

              <th
                class="px-4 py-3 text-center"
              >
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

              <td
                class="px-4 py-4"
              >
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
              </td>

              <td
                class="px-4 py-4 text-slate-600"
              >
                {{
                  formatDate(
                    item.attendance_date
                  )
                }}
              </td>

              <td
                class="px-4 py-4"
              >
                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold"
                  :class="
                    requestTypeClass(
                      item.request_type
                    )
                  "
                >
                  {{
                    requestTypeLabel(
                      item.request_type
                    )
                  }}
                </span>
              </td>

              <td
                class="max-w-xs px-4 py-4 text-slate-600"
              >
                {{
                  item.reason || "-"
                }}
              </td>

              <td
                class="px-4 py-4 text-center"
              >
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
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

              <td
                class="px-4 py-4"
              >

                <div
                  class="flex justify-center gap-2"
                >

                  <BaseActionButton
                    variant="primary"
                    title="Detail"
                    @click="
                      openDetail(item)
                    "
                  >
                    <Eye :size="16" />
                  </BaseActionButton>

                  <BaseActionButton
                    v-if="
                      item.approval_status ===
                      'pending'
                    "
                    variant="success"
                    title="Setujui"
                    @click="
                      approveItem(item)
                    "
                  >
                    <Check :size="16" />
                  </BaseActionButton>

                  <BaseActionButton
                    v-if="
                      item.approval_status ===
                      'pending'
                    "
                    variant="danger"
                    title="Tolak"
                    @click="
                      rejectItem(item)
                    "
                  >
                    <XCircle :size="16" />
                  </BaseActionButton>

                </div>

              </td>

            </tr>

            <!-- EMPTY -->
            <tr
              v-if="
                !loading &&
                data.length === 0
              "
            >
              <td
                colspan="6"
                class="px-6 py-12 text-center"
              >
                <p
                  class="font-medium text-slate-600"
                >
                  Belum ada pengajuan absensi.
                </p>

                <p
                  class="mt-1 text-xs text-slate-400"
                >
                  Pengajuan sakit, izin, WFH,
                  dinas, atau cuti akan muncul
                  di sini.
                </p>
              </td>
            </tr>

            <!-- LOADING -->
            <tr v-if="loading">
              <td
                colspan="6"
                class="px-6 py-12 text-center"
              >
                <div
                  class="inline-flex items-center gap-2 text-sm text-slate-500"
                >
                  <span
                    class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
                  />

                  Memuat pengajuan...
                </div>
              </td>
            </tr>

          </tbody>

        </table>

      </div>
    </div>

    <!-- =====================================================
         DETAIL MODAL
    ====================================================== -->

    <div
      v-if="showDetail"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="closeDetail"
    >

      <div
        class="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl"
      >

        <div
          class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
        >

          <div>
            <h2
              class="text-lg font-bold text-slate-800"
            >
              Detail Pengajuan
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Informasi pengajuan absensi
            </p>
          </div>

          <button
            type="button"
            class="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            @click="closeDetail"
          >
            <XCircle :size="20" />
          </button>

        </div>

        <div
          class="space-y-4 p-6"
        >

          <div>
            <p
              class="text-xs text-slate-500"
            >
              Karyawan
            </p>

            <p
              class="mt-1 font-semibold text-slate-800"
            >
              {{
                selectedItem
                  ?.employee?.name ??
                "-"
              }}
            </p>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              {{
                selectedItem
                  ?.employee
                  ?.employee_number ??
                "-"
              }}
            </p>
          </div>

          <div
            class="grid grid-cols-2 gap-4"
          >

            <div>
              <p
                class="text-xs text-slate-500"
              >
                Tanggal
              </p>

              <p
                class="mt-1 text-sm font-medium text-slate-800"
              >
                {{
                  formatDate(
                    selectedItem?.attendance_date
                  )
                }}
              </p>
            </div>

            <div>
              <p
                class="text-xs text-slate-500"
              >
                Jenis
              </p>

              <p
                class="mt-1 text-sm font-medium text-slate-800"
              >
                {{
                  requestTypeLabel(
                    selectedItem?.request_type
                  )
                }}
              </p>
            </div>

          </div>

          <div>
            <p
              class="text-xs text-slate-500"
            >
              Alasan
            </p>

            <p
              class="mt-1 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700"
            >
              {{
                selectedItem?.reason ??
                "-"
              }}
            </p>
          </div>

          <!-- SURAT DOKTER -->
          <div
            v-if="
              selectedItem?.request_type ===
              'sick'
            "
          >
            <p
              class="text-xs text-slate-500"
            >
              Surat Dokter
            </p>

            <a
              v-if="
                selectedItem?.doctor_note_path
              "
              :href="
                selectedItem
                  ?.doctor_note_path
              "
              target="_blank"
              class="mt-1 inline-flex items-center gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <FileText :size="14" />
              Lihat Surat Dokter
            </a>

            <p
              v-else
              class="mt-1 text-sm text-slate-400"
            >
              Tidak ada surat dokter.
            </p>
          </div>

          <!-- ATTACHMENT -->
          <div
            v-if="
              selectedItem?.attachment_path
            "
          >
            <p
              class="text-xs text-slate-500"
            >
              Lampiran
            </p>

            <a
              :href="
                selectedItem
                  ?.attachment_path
              "
              target="_blank"
              class="mt-1 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <FileText :size="14" />
              Lihat Lampiran
            </a>
          </div>

          <div>
            <p
              class="text-xs text-slate-500"
            >
              Status
            </p>

            <span
              class="mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="
                approvalClass(
                  selectedItem?.approval_status
                )
              "
            >
              {{
                approvalLabel(
                  selectedItem?.approval_status
                )
              }}
            </span>
          </div>

          <!-- REJECTION REASON -->
          <div
            v-if="
              selectedItem?.rejection_reason
            "
          >
            <p
              class="text-xs text-slate-500"
            >
              Alasan Penolakan
            </p>

            <p
              class="mt-1 rounded-lg bg-red-50 p-3 text-sm leading-6 text-red-700"
            >
              {{
                selectedItem
                  ?.rejection_reason
              }}
            </p>
          </div>

        </div>

      </div>

    </div>

    <!-- =====================================================
         TAMBAH MANUAL MODAL
    ====================================================== -->

    <div
      v-if="showManualModal"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeManualModal"
    >

      <div
        class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >

        <!-- MODAL HEADER -->
        <div
          class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
        >

          <div class="flex items-center gap-3">

            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700"
            >
              <Plus :size="20" />
            </div>

            <div>
              <h2
                class="text-lg font-bold text-slate-800"
              >
                Tambah Manual Pengajuan
              </h2>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                HR dapat membuat pengajuan absensi
                secara manual.
              </p>
            </div>

          </div>

          <button
            type="button"
            :disabled="savingManual"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            @click="closeManualModal"
          >
            <X :size="20" />
          </button>

        </div>

        <!-- MODAL BODY -->
        <div
          class="overflow-y-auto px-6 py-5"
        >

          <!-- ERROR -->
          <div
            v-if="manualError"
            class="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {{ manualError }}
          </div>

          <!-- SUCCESS -->
          <div
            v-if="manualSuccess"
            class="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            {{ manualSuccess }}
          </div>

          <div class="space-y-5">

            <!-- KARYAWAN -->
            <div>
              <label
                class="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Karyawan
                <span class="text-red-500">
                  *
                </span>
              </label>

              <select
                v-model="
                  manualForm.employee_id
                "
                :disabled="
                  savingManual ||
                  loadingEmployees
                "
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400 disabled:bg-slate-50"
              >

                <option value="">
                  {{
                    loadingEmployees
                      ? "Memuat karyawan..."
                      : "Pilih karyawan"
                  }}
                </option>

                <option
                  v-for="employee in employees"
                  :key="employee.id"
                  :value="
                    String(employee.id)
                  "
                >
                  {{
                    employee.employee_number
                  }}
                  -
                  {{ employee.name }}
                </option>

              </select>
            </div>

            <!-- TANGGAL -->
            <div>
              <label
                class="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Tanggal Absensi
                <span class="text-red-500">
                  *
                </span>
              </label>

              <div class="relative">

                <CalendarDays
                  :size="17"
                  class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  v-model="
                    manualForm.attendance_date
                  "
                  type="date"
                  :disabled="
                    savingManual
                  "
                  class="w-full rounded-lg border border-slate-200 px-3 py-2.5 pl-10 text-sm outline-none focus:border-slate-400 disabled:bg-slate-50"
                />

              </div>
            </div>

            <!-- JENIS -->
            <div>
              <label
                class="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Jenis Pengajuan
                <span class="text-red-500">
                  *
                </span>
              </label>

              <select
                v-model="
                  manualForm.request_type
                "
                :disabled="
                  savingManual
                "
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400 disabled:bg-slate-50"
              >

                <option value="">
                  Pilih jenis pengajuan
                </option>

                <option value="izin">
                  Izin
                </option>

                <option value="sick">
                  Sakit
                </option>

                <option value="wfh">
                  WFH
                </option>

                <option value="dinas">
                  Dinas
                </option>

                <option value="cuti">
                  Cuti
                </option>

              </select>
            </div>

            <!-- SURAT DOKTER -->
            <div
              v-if="isManualSick"
              class="rounded-xl border border-red-100 bg-red-50/50 p-4"
            >

              <div class="mb-3">

                <p
                  class="text-sm font-semibold text-red-700"
                >
                  Surat Dokter
                </p>

                <p
                  class="mt-1 text-xs leading-5 text-red-600"
                >
                  Opsional. Upload surat dokter
                  apabila tersedia.
                </p>

              </div>

              <input
                ref="
                  manualDoctorNoteInput
                "
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                class="hidden"
                :disabled="
                  savingManual
                "
                @change="
                  handleManualDoctorNoteChange
                "
              />

              <button
                type="button"
                :disabled="
                  savingManual
                "
                @click="
                  manualDoctorNoteInput?.click()
                "
                class="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <Upload :size="16" />
                Pilih Surat Dokter
              </button>

              <div
                v-if="manualDoctorNote"
                class="mt-3 flex items-center justify-between rounded-lg border border-red-100 bg-white px-3 py-2.5"
              >

                <div
                  class="min-w-0"
                >
                  <p
                    class="truncate text-sm font-medium text-slate-700"
                  >
                    {{
                      manualDoctorNote.name
                    }}
                  </p>

                  <p
                    class="mt-0.5 text-xs text-slate-400"
                  >
                    {{
                      (
                        manualDoctorNote.size /
                        1024 /
                        1024
                      ).toFixed(2)
                    }}
                    MB
                  </p>
                </div>

                <button
                  type="button"
                  :disabled="
                    savingManual
                  "
                  @click="
                    removeManualDoctorNote
                  "
                  class="ml-3 rounded-lg p-2 text-red-500 hover:bg-red-50"
                >
                  <X :size="16" />
                </button>

              </div>

              <p
                class="mt-2 text-xs text-slate-400"
              >
                JPG, JPEG, PNG atau PDF.
                Maksimal 5 MB.
              </p>

            </div>

            <!-- ALASAN -->
            <div>
              <label
                class="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Alasan / Keterangan
                <span class="text-red-500">
                  *
                </span>
              </label>

              <textarea
                v-model="
                  manualForm.reason
                "
                rows="4"
                :disabled="
                  savingManual
                "
                placeholder="Tuliskan alasan pengajuan absensi..."
                class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400 disabled:bg-slate-50"
              />

            </div>

            <!-- LAMPIRAN -->
            <div>
              <label
                class="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Lampiran Tambahan
              </label>

              <input
                ref="
                  manualAttachmentInput
                "
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                class="hidden"
                :disabled="
                  savingManual
                "
                @change="
                  handleManualAttachmentChange
                "
              />

              <button
                type="button"
                :disabled="
                  savingManual
                "
                @click="
                  manualAttachmentInput?.click()
                "
                class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                <Upload :size="16" />
                Pilih Lampiran
              </button>

              <div
                v-if="manualAttachment"
                class="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
              >

                <div
                  class="min-w-0"
                >
                  <p
                    class="truncate text-sm font-medium text-slate-700"
                  >
                    {{
                      manualAttachment.name
                    }}
                  </p>

                  <p
                    class="mt-0.5 text-xs text-slate-400"
                  >
                    {{
                      (
                        manualAttachment.size /
                        1024 /
                        1024
                      ).toFixed(2)
                    }}
                    MB
                  </p>
                </div>

                <button
                  type="button"
                  :disabled="
                    savingManual
                  "
                  @click="
                    removeManualAttachment
                  "
                  class="ml-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X :size="16" />
                </button>

              </div>

              <p
                class="mt-2 text-xs text-slate-400"
              >
                Opsional. JPG, JPEG, PNG
                atau PDF. Maksimal 5 MB.
              </p>

            </div>

            <!-- INFO -->
            <div
              class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
            >
              <p
                class="text-xs leading-5 text-slate-600"
              >
                <span class="font-semibold">
                  Catatan:
                </span>
                Pengajuan manual tetap masuk
                sebagai pengajuan dan harus
                diproses melalui tombol
                <b>Setujui</b> atau
                <b>Tolak</b>.
              </p>
            </div>

          </div>

        </div>

        <!-- MODAL FOOTER -->
        <div
          class="flex flex-col-reverse gap-2 border-t border-slate-100 px-6 py-4 sm:flex-row sm:justify-end"
        >

          <BaseButton
            type="button"
            variant="secondary"
            :disabled="
              savingManual
            "
            @click="
              closeManualModal
            "
          >
            Batal
          </BaseButton>

          <BaseButton
            type="button"
            :loading="
              savingManual
            "
            @click="
              submitManualRequest
            "
          >
            <Send :size="16" />
            Simpan Pengajuan
          </BaseButton>

        </div>

      </div>

    </div>

  </div>
</template>
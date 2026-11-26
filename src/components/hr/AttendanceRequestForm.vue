<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  CalendarDays,
  FileText,
  Upload,
  X,
  Send,
  Loader2,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";

interface Employee {
  id: number;
  name: string;
  employee_number: string;
}

const emit = defineEmits<{
  success: [];
  cancel: [];
}>();

const loading = ref(false);
const loadingEmployee = ref(false);

const employees = ref<Employee[]>([]);

const form = ref({
  employee_id: "",
  attendance_date: "",
  request_type: "",
  reason: "",
});

const attachment = ref<File | null>(null);
const doctorNote = ref<File | null>(null);

const attachmentInput = ref<HTMLInputElement | null>(null);
const doctorNoteInput = ref<HTMLInputElement | null>(null);

const errorMessage = ref("");
const successMessage = ref("");

const isSick = computed(() => {
  return form.value.request_type === "sick";
});

const requestTypes = [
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
];

function handleAttachmentChange(
  event: Event
) {
  const target = event.target as HTMLInputElement;

  if (!target.files || !target.files[0]) {
    attachment.value = null;
    return;
  }

  const file = target.files[0];

  if (file.size > 5 * 1024 * 1024) {
    errorMessage.value =
      "Ukuran lampiran maksimal 5 MB.";

    target.value = "";
    attachment.value = null;

    return;
  }

  attachment.value = file;
}

function handleDoctorNoteChange(
  event: Event
) {
  const target = event.target as HTMLInputElement;

  if (!target.files || !target.files[0]) {
    doctorNote.value = null;
    return;
  }

  const file = target.files[0];

  if (file.size > 5 * 1024 * 1024) {
    errorMessage.value =
      "Ukuran surat dokter maksimal 5 MB.";

    target.value = "";
    doctorNote.value = null;

    return;
  }

  doctorNote.value = file;
}

function removeAttachment() {
  attachment.value = null;

  if (attachmentInput.value) {
    attachmentInput.value.value = "";
  }
}

function removeDoctorNote() {
  doctorNote.value = null;

  if (doctorNoteInput.value) {
    doctorNoteInput.value.value = "";
  }
}

function resetForm() {
  form.value = {
    employee_id: "",
    attendance_date: "",
    request_type: "",
    reason: "",
  };

  removeAttachment();
  removeDoctorNote();

  errorMessage.value = "";
  successMessage.value = "";
}

async function loadEmployees() {
  loadingEmployee.value = true;

  try {
    const response = await api.get("/employees", {
      params: {
        employment_status: "active",
        per_page: 1000,
      },
    });

    employees.value = response.data.data ?? [];
  } catch (error: any) {
    console.error(error);

    errorMessage.value =
      error?.response?.data?.message ??
      "Gagal memuat data karyawan.";
  } finally {
    loadingEmployee.value = false;
  }
}

function validateForm(): boolean {
  errorMessage.value = "";

  if (!form.value.employee_id) {
    errorMessage.value =
      "Karyawan wajib dipilih.";

    return false;
  }

  if (!form.value.attendance_date) {
    errorMessage.value =
      "Tanggal absensi wajib diisi.";

    return false;
  }

  if (!form.value.request_type) {
    errorMessage.value =
      "Jenis pengajuan wajib dipilih.";

    return false;
  }

  if (!form.value.reason.trim()) {
    errorMessage.value =
      "Alasan pengajuan wajib diisi.";

    return false;
  }

  if (form.value.reason.trim().length < 3) {
    errorMessage.value =
      "Alasan minimal 3 karakter.";

    return false;
  }

  return true;
}

async function submitRequest() {
  if (!validateForm()) {
    return;
  }

  loading.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    const formData = new FormData();

    formData.append(
      "employee_id",
      form.value.employee_id
    );

    formData.append(
      "attendance_date",
      form.value.attendance_date
    );

    formData.append(
      "request_type",
      form.value.request_type
    );

    formData.append(
      "reason",
      form.value.reason.trim()
    );

    if (attachment.value) {
      formData.append(
        "attachment",
        attachment.value
      );
    }

    /*
     * Surat dokter hanya dikirim
     * apabila jenis pengajuan = sakit.
     */
    if (
      form.value.request_type === "sick" &&
      doctorNote.value
    ) {
      formData.append(
        "doctor_note",
        doctorNote.value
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

    successMessage.value =
      response.data?.message ??
      "Pengajuan absensi berhasil dikirim.";

    resetForm();

    setTimeout(() => {
      emit("success");
    }, 800);
  } catch (error: any) {
    console.error(error);

    const errors =
      error?.response?.data?.errors;

    if (errors) {
      const firstError =
        Object.values(errors)[0];

      errorMessage.value = Array.isArray(
        firstError
      )
        ? String(firstError[0])
        : String(firstError);
    } else {
      errorMessage.value =
        error?.response?.data?.message ??
        "Gagal mengirim pengajuan absensi.";
    }
  } finally {
    loading.value = false;
  }
}

function cancelForm() {
  if (loading.value) return;

  emit("cancel");
}

onMounted(() => {
  loadEmployees();
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div>
      <div class="flex items-center gap-3">
        <div
          class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700"
        >
          <FileText :size="21" />
        </div>

        <div>
          <h1
            class="text-xl font-bold text-slate-800"
          >
            Pengajuan Absensi
          </h1>

          <p
            class="mt-1 text-sm text-slate-500"
          >
            Ajukan izin, sakit, WFH, dinas,
            atau cuti.
          </p>
        </div>
      </div>
    </div>

    <!-- ALERT ERROR -->
    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- ALERT SUCCESS -->
    <div
      v-if="successMessage"
      class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ successMessage }}
    </div>

    <!-- FORM -->
    <div
      class="rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <div
        class="border-b border-slate-100 px-6 py-5"
      >
        <h2
          class="font-semibold text-slate-800"
        >
          Form Pengajuan
        </h2>

        <p
          class="mt-1 text-xs text-slate-500"
        >
          Lengkapi data pengajuan absensi
          dengan benar.
        </p>
      </div>

      <form
        @submit.prevent="submitRequest"
        class="space-y-6 p-6"
      >

        <!-- KARYAWAN -->
        <div>
          <label
            class="mb-1.5 block text-xs font-semibold text-slate-600"
          >
            Karyawan
            <span class="text-red-500">*</span>
          </label>

          <select
            v-model="form.employee_id"
            :disabled="loadingEmployee || loading"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-slate-400 disabled:bg-slate-50"
          >
            <option value="">
              {{
                loadingEmployee
                  ? "Memuat karyawan..."
                  : "Pilih karyawan"
              }}
            </option>

            <option
              v-for="employee in employees"
              :key="employee.id"
              :value="String(employee.id)"
            >
              {{ employee.employee_number }}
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
            <span class="text-red-500">*</span>
          </label>

          <div class="relative">
            <CalendarDays
              :size="17"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="form.attendance_date"
              type="date"
              :disabled="loading"
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 pl-10 text-sm outline-none transition focus:border-slate-400 disabled:bg-slate-50"
            />
          </div>
        </div>

        <!-- JENIS -->
        <div>
          <label
            class="mb-1.5 block text-xs font-semibold text-slate-600"
          >
            Jenis Pengajuan
            <span class="text-red-500">*</span>
          </label>

          <select
            v-model="form.request_type"
            :disabled="loading"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-slate-400 disabled:bg-slate-50"
          >
            <option value="">
              Pilih jenis pengajuan
            </option>

            <option
              v-for="item in requestTypes"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </option>
          </select>
        </div>

        <!-- SURAT DOKTER -->
        <div
          v-if="isSick"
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
              Upload surat dokter jika memiliki
              surat keterangan sakit. Field ini
              bersifat opsional.
            </p>
          </div>

          <input
            ref="doctorNoteInput"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            :disabled="loading"
            class="hidden"
            @change="handleDoctorNoteChange"
          />

          <button
            type="button"
            :disabled="loading"
            @click="doctorNoteInput?.click()"
            class="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload :size="16" />
            Pilih Surat Dokter
          </button>

          <div
            v-if="doctorNote"
            class="mt-3 flex items-center justify-between rounded-lg border border-red-100 bg-white px-3 py-2.5"
          >
            <div class="min-w-0">
              <p
                class="truncate text-sm font-medium text-slate-700"
              >
                {{ doctorNote.name }}
              </p>

              <p
                class="mt-0.5 text-xs text-slate-400"
              >
                {{
                  (
                    doctorNote.size /
                    1024 /
                    1024
                  ).toFixed(2)
                }}
                MB
              </p>
            </div>

            <button
              type="button"
              :disabled="loading"
              @click="removeDoctorNote"
              class="ml-3 rounded-lg p-2 text-red-500 transition hover:bg-red-50"
            >
              <X :size="16" />
            </button>
          </div>

          <p
            class="mt-2 text-xs text-slate-400"
          >
            Format: JPG, JPEG, PNG, PDF.
            Maksimal 5 MB.
          </p>
        </div>

        <!-- ALASAN -->
        <div>
          <label
            class="mb-1.5 block text-xs font-semibold text-slate-600"
          >
            Alasan / Keterangan
            <span class="text-red-500">*</span>
          </label>

          <textarea
            v-model="form.reason"
            rows="4"
            :disabled="loading"
            placeholder="Tuliskan alasan pengajuan absensi..."
            class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-slate-400 disabled:bg-slate-50"
          />
        </div>

        <!-- ATTACHMENT -->
        <div>
          <label
            class="mb-1.5 block text-xs font-semibold text-slate-600"
          >
            Lampiran Tambahan
          </label>

          <input
            ref="attachmentInput"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            :disabled="loading"
            class="hidden"
            @change="handleAttachmentChange"
          />

          <button
            type="button"
            :disabled="loading"
            @click="attachmentInput?.click()"
            class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload :size="16" />
            Pilih Lampiran
          </button>

          <div
            v-if="attachment"
            class="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
          >
            <div class="min-w-0">
              <p
                class="truncate text-sm font-medium text-slate-700"
              >
                {{ attachment.name }}
              </p>

              <p
                class="mt-0.5 text-xs text-slate-400"
              >
                {{
                  (
                    attachment.size /
                    1024 /
                    1024
                  ).toFixed(2)
                }}
                MB
              </p>
            </div>

            <button
              type="button"
              :disabled="loading"
              @click="removeAttachment"
              class="ml-3 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
            >
              <X :size="16" />
            </button>
          </div>

          <p
            class="mt-2 text-xs text-slate-400"
          >
            Opsional. Format JPG, JPEG, PNG,
            PDF. Maksimal 5 MB.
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
            Pengajuan akan masuk ke HR untuk
            diperiksa dan disetujui terlebih
            dahulu sebelum masuk ke Data Absensi.
          </p>
        </div>

        <!-- BUTTON -->
        <div
          class="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"
        >
          <BaseButton
            type="button"
            variant="secondary"
            :disabled="loading"
            @click="cancelForm"
          >
            Batal
          </BaseButton>

          <BaseButton
            type="submit"
            :loading="loading"
          >
            <Loader2
              v-if="loading"
              :size="16"
            />

            <Send
              v-else
              :size="16"
            />

            Kirim Pengajuan
          </BaseButton>
        </div>

      </form>
    </div>
  </div>
</template>
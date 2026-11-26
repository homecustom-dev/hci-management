<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Upload,
  FileSpreadsheet,
  X,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Search,
} from 'lucide-vue-next'
import * as XLSX from 'xlsx'
import api from '@/services/api'

interface ResiRow {
  order_number: string
  courier: string
  resi: string
}

const selectedFile = ref<File | null>(null)
const isDragging = ref(false)
const isReading = ref(false)
const isImporting = ref(false)

const errorMessage = ref('')
const successMessage = ref('')

const previewData = ref<ResiRow[]>([])
const importResult = ref<any>(null)

const fileInput = ref<HTMLInputElement | null>(null)

const headers = [
  'Nomor Pesanan',
  'Kurir',
  'No. Resi',
]

const canImport = computed(() => {
  return (
    previewData.value.length > 0 &&
    !isImporting.value
  )
})

function openFileDialog() {
  fileInput.value?.click()
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement

  if (!target.files || target.files.length === 0) {
    return
  }

  selectFile(target.files[0])
}

function selectFile(file: File) {
  errorMessage.value = ''
  successMessage.value = ''
  importResult.value = null
  previewData.value = []

  const extension = file.name
    .split('.')
    .pop()
    ?.toLowerCase()

  if (!['xls', 'xlsx'].includes(extension || '')) {
    errorMessage.value =
      'Format file tidak valid. Gunakan file Excel .xls atau .xlsx.'
    return
  }

  selectedFile.value = file

  readExcel(file)
}

function handleDrop(event: DragEvent) {
  event.preventDefault()
  isDragging.value = false

  const file = event.dataTransfer?.files?.[0]

  if (!file) {
    return
  }

  selectFile(file)
}

function removeFile() {
  selectedFile.value = null
  previewData.value = []
  importResult.value = null
  errorMessage.value = ''
  successMessage.value = ''

  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

function normalizeText(value: unknown): string {
  if (
    value === null ||
    value === undefined
  ) {
    return ''
  }

  return String(value).trim()
}

function normalizeHeader(value: unknown): string {
  return normalizeText(value)
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function findColumn(
  headers: string[],
  aliases: string[],
): number {
  const normalizedAliases =
    aliases.map(normalizeHeader)

  return headers.findIndex((header) =>
    normalizedAliases.includes(
      normalizeHeader(header),
    ),
  )
}

function formatCell(value: unknown): string {
  if (
    value === null ||
    value === undefined
  ) {
    return ''
  }

  if (value instanceof Date) {
    return value.toLocaleDateString('id-ID')
  }

  return String(value).trim()
}

async function readExcel(file: File) {
  isReading.value = true
  errorMessage.value = ''
  previewData.value = []

  try {
    const buffer = await file.arrayBuffer()

    const workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: true,
    })

    if (!workbook.SheetNames.length) {
      throw new Error(
        'File Excel tidak memiliki sheet.'
      )
    }

    const worksheet =
      workbook.Sheets[
        workbook.SheetNames[0]
      ]

    const rows = XLSX.utils.sheet_to_json<
      Record<string, unknown>
    >(worksheet, {
      defval: '',
      raw: false,
    })

    if (!rows.length) {
      throw new Error(
        'Data Excel kosong.'
      )
    }

    const excelHeaders = Object.keys(rows[0])

    const orderNumberColumn =
      findColumn(excelHeaders, [
        'nomor pesanan',
        'no pesanan',
        'no. pesanan',
        'nomor order',
        'order number',
        'order_number',
        'order id',
        'order_id',
      ])

    const courierColumn =
      findColumn(excelHeaders, [
        'kurir',
        'courier',
        'logistics',
        'shipping provider',
        'shipping',
        'nama kurir',
      ])

    const resiColumn =
      findColumn(excelHeaders, [
        'no resi',
        'no. resi',
        'nomor resi',
        'resi',
        'tracking number',
        'tracking_number',
        'waybill',
      ])

    if (orderNumberColumn === -1) {
      throw new Error(
        'Kolom Nomor Pesanan tidak ditemukan di Excel.'
      )
    }

    if (resiColumn === -1) {
      throw new Error(
        'Kolom No. Resi tidak ditemukan di Excel.'
      )
    }

    const orderNumberHeader =
      excelHeaders[orderNumberColumn]

    const courierHeader =
      courierColumn >= 0
        ? excelHeaders[courierColumn]
        : ''

    const resiHeader =
      excelHeaders[resiColumn]

    const mappedRows: ResiRow[] = []

    rows.forEach((row) => {
      const orderNumber =
        normalizeText(
          row[orderNumberHeader],
        )

      const courier =
        courierColumn >= 0
          ? normalizeText(
              row[courierHeader],
            )
          : ''

      const resi =
        normalizeText(
          row[resiHeader],
        )

      if (
        !orderNumber &&
        !resi
      ) {
        return
      }

      mappedRows.push({
        order_number: orderNumber,
        courier,
        resi,
      })
    })

    previewData.value = mappedRows

    if (!previewData.value.length) {
      throw new Error(
        'Tidak ada data resi yang dapat dibaca dari Excel.'
      )
    }

    console.log(
      '[RESI EXCEL]',
      previewData.value,
    )
  } catch (error: any) {
    console.error(
      '[RESI EXCEL ERROR]',
      error,
    )

    errorMessage.value =
      error?.message ||
      'Gagal membaca file Excel.'
  } finally {
    isReading.value = false
  }
}

async function importResi() {
  if (!previewData.value.length) {
    errorMessage.value =
      'Tidak ada data resi untuk diimport.'
    return
  }

  isImporting.value = true
  errorMessage.value = ''
  successMessage.value = ''
  importResult.value = null

  try {
    const response = await api.post(
      '/ecommerce/orders/import-resi',
      {
        rows: previewData.value,
      },
    )

    importResult.value =
      response.data

    const summary =
      response.data?.summary

    successMessage.value =
      `Import resi selesai. ${
        summary?.updated ?? 0
      } resi berhasil diperbarui.`

  } catch (error: any) {
    console.error(
      '[IMPORT RESI ERROR]',
      error,
    )

    errorMessage.value =
      error?.response?.data?.message ||
      'Import resi gagal. Gagal menghubungkan ke server Laravel.'
  } finally {
    isImporting.value = false
  }
}

function resetAll() {
  selectedFile.value = null
  previewData.value = []
  importResult.value = null
  errorMessage.value = ''
  successMessage.value = ''

  if (fileInput.value) {
    fileInput.value.value = ''
  }
}
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div>
      <h1
        class="text-2xl font-bold text-slate-900"
      >
        Import Resi
      </h1>

      <p
        class="mt-1 text-sm text-slate-500"
      >
        Import nomor resi dari Excel untuk
        memperbarui pesanan marketplace.
      </p>
    </div>

    <!-- ALERT ERROR -->
    <div
      v-if="errorMessage"
      class="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <AlertCircle
        :size="18"
        class="mt-0.5 shrink-0"
      />

      <div>
        <p class="font-semibold">
          Import gagal
        </p>

        <p class="mt-1">
          {{ errorMessage }}
        </p>
      </div>
    </div>

    <!-- ALERT SUCCESS -->
    <div
      v-if="successMessage"
      class="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      <CheckCircle2
        :size="18"
        class="mt-0.5 shrink-0"
      />

      <div>
        <p class="font-semibold">
          Import berhasil
        </p>

        <p class="mt-1">
          {{ successMessage }}
        </p>
      </div>
    </div>

    <!-- UPLOAD -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >

      <div
        v-if="!selectedFile"
        class="rounded-xl border-2 border-dashed p-10 text-center transition"
        :class="
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
        "
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop="handleDrop"
        @click="openFileDialog"
      >

        <input
          ref="fileInput"
          type="file"
          accept=".xls,.xlsx"
          class="hidden"
          @change="handleFileChange"
        />

        <div
          class="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-blue-600"
        >
          <Upload :size="26" />
        </div>

        <h2
          class="mt-4 text-lg font-semibold text-slate-900"
        >
          Upload File Excel Resi
        </h2>

        <p
          class="mt-2 text-sm text-slate-500"
        >
          Drag & drop file Excel di sini atau
          klik untuk memilih file.
        </p>

        <p
          class="mt-2 text-xs text-slate-400"
        >
          Format yang didukung: .xls dan .xlsx
        </p>

      </div>

      <!-- FILE TERPILIH -->
      <div
        v-else
        class="flex flex-col gap-4 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between"
      >

        <div class="flex items-center gap-3">

          <div
            class="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-blue-600"
          >
            <FileSpreadsheet :size="22" />
          </div>

          <div>
            <p
              class="font-semibold text-slate-800"
            >
              {{ selectedFile.name }}
            </p>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              {{
                (
                  selectedFile.size / 1024
                ).toFixed(1)
              }}
              KB
            </p>
          </div>

        </div>

        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          :disabled="isReading || isImporting"
          @click="removeFile"
        >
          <X :size="16" />
          Ganti File
        </button>

      </div>

    </div>

    <!-- READING -->
    <div
      v-if="isReading"
      class="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-4 text-sm text-blue-700"
    >
      <RefreshCw
        :size="18"
        class="animate-spin"
      />

      Membaca data Excel...
    </div>

    <!-- PREVIEW -->
    <div
      v-if="
        !isReading &&
        previewData.length
      "
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <div
        class="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >

        <div>
          <h2
            class="font-semibold text-slate-900"
          >
            Preview Data Resi
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            {{ previewData.length }}
            data ditemukan dari Excel.
          </p>
        </div>

        <div
          class="flex items-center gap-2"
        >
          <button
            type="button"
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            :disabled="
              isImporting
            "
            @click="resetAll"
          >
            Reset
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="
              !canImport
            "
            @click="importResi"
          >
            <RefreshCw
              v-if="isImporting"
              :size="16"
              class="animate-spin"
            />

            <Upload
              v-else
              :size="16"
            />

            {{
              isImporting
                ? 'Mengimport...'
                : 'Import Resi'
            }}
          </button>
        </div>

      </div>

      <div
        class="overflow-x-auto"
      >
        <table
          class="min-w-full text-sm"
        >

          <thead>
            <tr
              class="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              <th
                class="px-5 py-3"
              >
                Nomor Pesanan
              </th>

              <th
                class="px-5 py-3"
              >
                Kurir
              </th>

              <th
                class="px-5 py-3"
              >
                No. Resi
              </th>
            </tr>
          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >
            <tr
              v-for="(
                row,
                index
              ) in previewData.slice(
                0,
                100
              )"
              :key="index"
              class="hover:bg-slate-50"
            >

              <td
                class="px-5 py-3 font-medium text-slate-800"
              >
                {{
                  row.order_number ||
                  '-'
                }}
              </td>

              <td
                class="px-5 py-3 text-slate-600"
              >
                {{
                  row.courier ||
                  '-'
                }}
              </td>

              <td
                class="px-5 py-3 font-medium text-blue-600"
              >
                {{
                  row.resi ||
                  '-'
                }}
              </td>

            </tr>
          </tbody>

        </table>
      </div>

      <div
        v-if="previewData.length > 100"
        class="border-t border-slate-200 px-5 py-3 text-xs text-slate-500"
      >
        Menampilkan 100 data pertama dari
        {{ previewData.length }} data.
      </div>

    </div>

    <!-- HASIL IMPORT -->
    <div
      v-if="importResult?.summary"
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >

      <h2
        class="font-semibold text-slate-900"
      >
        Hasil Import
      </h2>

      <div
        class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3"
      >

        <div
          class="rounded-xl bg-slate-50 p-4"
        >
          <p
            class="text-xs text-slate-500"
          >
            Total Data
          </p>

          <p
            class="mt-1 text-2xl font-bold text-slate-900"
          >
            {{
              importResult.summary.total ??
              0
            }}
          </p>
        </div>

        <div
          class="rounded-xl bg-emerald-50 p-4"
        >
          <p
            class="text-xs text-emerald-600"
          >
            Berhasil Diperbarui
          </p>

          <p
            class="mt-1 text-2xl font-bold text-emerald-700"
          >
            {{
              importResult.summary.updated ??
              0
            }}
          </p>
        </div>

        <div
          class="rounded-xl bg-amber-50 p-4"
        >
          <p
            class="text-xs text-amber-600"
          >
            Dilewati
          </p>

          <p
            class="mt-1 text-2xl font-bold text-amber-700"
          >
            {{
              importResult.summary.skipped ??
              0
            }}
          </p>
        </div>

      </div>

      <!-- ERROR ROWS -->
      <div
        v-if="
          importResult.errors?.length
        "
        class="mt-5"
      >

        <h3
          class="text-sm font-semibold text-red-700"
        >
          Data yang tidak berhasil diproses
        </h3>

        <div
          class="mt-2 overflow-x-auto rounded-lg border border-red-200"
        >
          <table
            class="min-w-full text-xs"
          >

            <thead
              class="bg-red-50"
            >
              <tr>
                <th
                  class="px-4 py-2 text-left"
                >
                  Baris
                </th>

                <th
                  class="px-4 py-2 text-left"
                >
                  Nomor Pesanan
                </th>

                <th
                  class="px-4 py-2 text-left"
                >
                  Keterangan
                </th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(
                  error,
                  index
                ) in importResult.errors"
                :key="index"
                class="border-t border-red-100"
              >
                <td
                  class="px-4 py-2"
                >
                  {{ error.row }}
                </td>

                <td
                  class="px-4 py-2"
                >
                  {{
                    error.order_number ||
                    '-'
                  }}
                </td>

                <td
                  class="px-4 py-2 text-red-700"
                >
                  {{ error.message }}
                </td>
              </tr>
            </tbody>

          </table>
        </div>

      </div>

    </div>

    <!-- FORMAT EXCEL -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >

      <div
        class="flex items-start gap-3"
      >
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
        >
          <Search :size="20" />
        </div>

        <div>
          <h3
            class="font-semibold text-slate-900"
          >
            Format Excel
          </h3>

          <p
            class="mt-1 text-sm text-slate-500"
          >
            Pastikan file memiliki minimal
            kolom berikut:
          </p>

          <div
            class="mt-3 overflow-x-auto"
          >
            <table
              class="text-xs"
            >
              <thead>
                <tr
                  class="text-left text-slate-400"
                >
                  <th
                    class="pr-8 pb-2"
                  >
                    Nomor Pesanan
                  </th>

                  <th
                    class="pr-8 pb-2"
                  >
                    Kurir
                  </th>

                  <th
                    class="pb-2"
                  >
                    No. Resi
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr
                  class="font-medium text-slate-700"
                >
                  <td
                    class="pr-8"
                  >
                    SHP-RSKEKQLAST
                  </td>

                  <td
                    class="pr-8"
                  >
                    JNE
                  </td>

                  <td>
                    JNE123456789
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>
      </div>

    </div>

  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  LoaderCircle,
  ShieldCheck,
  ArrowRight,
  Building2,
} from "lucide-vue-next";

import { login as loginService } from "@/services/auth";

const router = useRouter();

const email = ref("");
const password = ref("");
const showPassword = ref(false);
const loading = ref(false);
const error = ref("");

async function login() {
  error.value = "";

  if (!email.value || !password.value) {
    error.value = "Email dan password wajib diisi.";
    return;
  }

  loading.value = true;

  try {
    const response = await loginService({
      email: email.value,
      password: password.value,
    });

    console.log("Login berhasil:", response.data);

    await router.push("/");
  } catch (err: any) {
    console.error("Login error:", err.response?.data || err);

    error.value =
      err.response?.data?.errors?.email?.[0] ||
      err.response?.data?.message ||
      "Tidak dapat terhubung ke server. Silakan coba lagi.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-100 lg:grid lg:grid-cols-2">
    <!-- PANEL BRANDING -->
    <section
      class="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16"
    >
      <div class="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10"></div>
      <div class="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10"></div>
      <div class="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl"></div>

      <div class="relative z-10">
        <div class="flex items-center gap-3">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold shadow-lg shadow-blue-900/30">
            H
          </div>

          <div>
            <h1 class="!text-white text-lg font-bold tracking-wide">
              HOME CUSTOM
            </h1>
            <p class="text-[10px] tracking-[0.35em] text-slate-400">
              INDONESIA
            </p>
          </div>
        </div>
      </div>

      <div class="relative z-10 max-w-xl">
        <div class="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold tracking-wider text-blue-300">
          <ShieldCheck :size="15" />
          HCI MANAGEMENT SYSTEM
        </div>

        <h2 class="!text-white text-4xl font-bold leading-tight xl:text-5xl">
          Satu Sistem.
          <span class="text-blue-400">Semua Operasional</span>
          Lebih Terorganisir.
        </h2>

        <p class="mt-6 max-w-lg text-sm leading-7 text-slate-400 xl:text-base">
          Platform terintegrasi untuk membantu pengelolaan
          sumber daya manusia, keuangan, operasional cabang,
          dan administrasi Home Custom Indonesia.
        </p>

        <div class="mt-10 grid grid-cols-2 gap-3">
          <div class="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <Building2 :size="21" class="mb-3 text-blue-400" />
            <p class="text-sm font-semibold text-white">Manajemen Cabang</p>
            <p class="mt-1 text-xs text-slate-500">Operasional terintegrasi</p>
          </div>

          <div class="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <ShieldCheck :size="21" class="mb-3 text-blue-400" />
            <p class="text-sm font-semibold text-white">Kontrol Akses</p>
            <p class="mt-1 text-xs text-slate-500">Pengelolaan hak pengguna</p>
          </div>
        </div>
      </div>

      <p class="relative z-10 text-xs text-slate-500">
        © 2026 Home Custom Indonesia. All rights reserved.
      </p>
    </section>

    <!-- PANEL LOGIN -->
    <section class="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
      <div class="w-full max-w-md">
        <!-- BRAND MOBILE -->
        <div class="mb-10 flex items-center gap-3 lg:hidden">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-xl font-bold text-white">
            H
          </div>

          <div>
            <h1 class="!text-slate-900 font-bold tracking-wide">
              HOME CUSTOM
            </h1>
            <p class="text-[10px] tracking-[0.3em] text-slate-500">
              INDONESIA
            </p>
          </div>
        </div>

        <!-- LOGIN CARD -->
        <div class="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <div class="mb-8">
            <div class="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <LockKeyhole :size="23" />
            </div>

            <p class="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
              Account Access
            </p>

            <h2 class="text-2xl font-bold tracking-tight text-slate-900">
              Selamat Datang
            </h2>

            <p class="mt-2 text-sm leading-6 text-slate-500">
              Masuk menggunakan akun yang telah terdaftar
              untuk mengakses sistem HCI Management.
            </p>
          </div>

          <form @submit.prevent="login" class="space-y-5">
            <!-- EMAIL -->
            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700">
                Email
              </label>

              <div class="relative">
                <Mail
                  :size="18"
                  class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  v-model="email"
                  type="email"
                  placeholder="nama@email.com"
                  autocomplete="username"
                  required
                  class="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />
              </div>
            </div>

            <!-- PASSWORD -->
            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div class="relative">
                <LockKeyhole
                  :size="18"
                  class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="Masukkan password"
                  autocomplete="current-password"
                  required
                  class="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />

                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  class="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                  :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                >
                  <EyeOff v-if="showPassword" :size="18" />
                  <Eye v-else :size="18" />
                </button>
              </div>
            </div>

            <!-- ERROR -->
            <div
              v-if="error"
              class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
            >
              {{ error }}
            </div>

            <!-- LOGIN BUTTON -->
            <button
              type="submit"
              :disabled="loading"
              class="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white shadow-sm shadow-blue-900/10 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LoaderCircle
                v-if="loading"
                :size="19"
                class="animate-spin"
              />

              <span>
                {{ loading ? "Memproses Login..." : "Masuk ke Sistem" }}
              </span>

              <ArrowRight v-if="!loading" :size="18" />
            </button>
          </form>

          <div class="mt-8 border-t border-slate-100 pt-6">
            <div class="flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck :size="15" />
              Akses khusus pengguna terdaftar
            </div>
          </div>
        </div>

        <p class="mt-7 text-center text-xs text-slate-400">
          © 2026 Home Custom Indonesia
        </p>
      </div>
    </section>
  </div>
</template>

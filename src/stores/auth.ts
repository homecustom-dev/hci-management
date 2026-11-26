import { ref } from "vue";
import { getCurrentUser, type AuthUser } from "@/services/auth";

const user = ref<AuthUser | null>(null);
const initialized = ref(false);
const loading = ref(false);

export function useAuth() {
  async function fetchUser() {
    if (initialized.value || loading.value) {
      return user.value;
    }

    loading.value = true;

    try {
      user.value = await getCurrentUser();

      console.log("[AUTH] User:", user.value);
      console.log("[AUTH] Roles:", user.value?.roles);
      console.log("[AUTH] Permissions:", user.value?.permissions);

      return user.value;
    } catch (error: any) {
      console.error("[AUTH] Gagal mengambil user:", error);

      user.value = null;

      return null;
    } finally {
      loading.value = false;
      initialized.value = true;
    }
  }

  function clearUser() {
    user.value = null;
    initialized.value = false;
  }

  return {
    user,
    initialized,
    loading,
    fetchUser,
    clearUser,
  };
}
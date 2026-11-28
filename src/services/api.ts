import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const LARAVEL_BASE_URL = import.meta.env.VITE_LARAVEL_BASE_URL;

const api = axios.create({
  baseURL: API_BASE_URL,

  withCredentials: true,
  withXSRFToken: true,

  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },

  timeout: 15000,
});

/**
 * Ambil CSRF cookie dari Laravel Sanctum.
 */
export async function getCsrfCookie() {
  try {
    await axios.get(
      `${LARAVEL_BASE_URL}/sanctum/csrf-cookie`,
      {
        withCredentials: true,

        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      }
    );

    console.log("CSRF COOKIE BERHASIL DIAMBIL");
  } catch (error: any) {
    console.error("GAGAL MENGAMBIL CSRF COOKIE");
    console.error("STATUS:", error?.response?.status);
    console.error("DATA:", error?.response?.data);
    console.error("MESSAGE:", error?.message);

    throw error;
  }
}

/**
 * Request interceptor.
 *
 * Untuk request yang membutuhkan session Sanctum,
 * pastikan CSRF cookie sudah tersedia sebelum request.
 */
api.interceptors.request.use(
  async (config) => {
    console.log(
      "[API REQUEST]",
      config.method?.toUpperCase(),
      `${config.baseURL}${config.url}`
    );

    return config;
  },
  (error) => {
    console.error("[API REQUEST ERROR]", error);
    return Promise.reject(error);
  }
);

/**
 * Response interceptor.
 */
api.interceptors.response.use(
  (response) => {
    console.log(
      "[API RESPONSE]",
      response.status,
      response.config.url
    );

    return response;
  },

  async (error) => {
    console.error("[API RESPONSE ERROR]");

    console.error(
      "STATUS:",
      error?.response?.status
    );

    console.error(
      "URL:",
      error?.config?.url
    );

    console.error(
      "DATA:",
      error?.response?.data
    );

    console.error(
      "MESSAGE:",
      error?.message
    );

    return Promise.reject(error);
  }
);

export default api;
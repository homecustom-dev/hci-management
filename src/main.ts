import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "./router";
import "./assets/styles/main.css";

async function bootstrap() {
  const app = createApp(App);

  app.use(createPinia());
  app.use(router);

  // Tunggu pemeriksaan router selesai sebelum menampilkan aplikasi
  await router.isReady();

  app.mount("#app");
}

bootstrap();

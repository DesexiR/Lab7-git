import { defineConfig } from "vite";

export default defineConfig({
  // Относительные пути к ассетам: сайт живёт в подпапке GitHub Pages
  // (https://<user>.github.io/PSUTI-Code-Lab7/), а не в корне домена.
  base: "./",
});

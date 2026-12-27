import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";

// Un único index.html con todo el JS y el CSS dentro: el informe funciona sin conexión
// y no hace ninguna petición externa (principio 6).
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile({ removeViteModuleLoader: true })],
  build: { outDir: "dist", assetsInlineLimit: Number.MAX_SAFE_INTEGER, cssCodeSplit: false },
  test: { environment: "node" },
});

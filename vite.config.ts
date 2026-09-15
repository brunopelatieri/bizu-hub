import path from "node:path";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { reactRouterHonoServer } from "react-router-hono-server/dev";
import { defineConfig } from "vite";

export default defineConfig({
  // 5173 está no intervalo reservado do Windows (5141–5240). Use 4000 em dev.
  server: {
    port: 4000,
    strictPort: false,
  },
  plugins: [
    // Cria/serve o servidor Hono (dev + prod) que envolve o handler SSR do RR7.
    // Deve vir ANTES do reactRouter().
    reactRouterHonoServer(),
    reactRouter(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});

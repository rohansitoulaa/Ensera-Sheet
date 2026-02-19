import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwindcss()],

  // ✅ THIS is the critical part
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },

  build: {
    outDir: "dist",
    emptyOutDir: true,
    lib: {
      entry: path.resolve(__dirname, "src/entry.tsx"),
      formats: ["es"],
      fileName: () => "entry.js",
    },
    rollupOptions: {
      output: {
        exports: "named",
      },
    },
  },
});

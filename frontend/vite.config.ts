import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site from a subfolder named after the repository.
  // If the repository gets a different name, change this to match it.
  base: "/shoulder-view-trainer/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // Lets code write "@/components/..." instead of long relative paths.
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
  },
  server: { port: 3000 },
});

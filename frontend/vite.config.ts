import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const src = (file: string) => path.resolve(__dirname, "./src", file);
const pkg = (name: string) => path.resolve(__dirname, "./node_modules", name);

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
      // These two small wrapper files sit in front of the real packages.
      { find: /^lucide-react$/, replacement: src("lib/lucide-react.tsx") },
      { find: "lucide-react-upstream", replacement: pkg("lucide-react") },
      { find: /^recharts$/, replacement: src("lib/recharts.tsx") },
      { find: "recharts-upstream", replacement: pkg("recharts") },
    ],
  },
  server: { port: 3000 },
});

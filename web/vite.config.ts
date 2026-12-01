import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// GitHub Pages serverar projektet under /panem-system/. Samma base används lokalt
// (dev och preview), så att sökvägarna blir likadana överallt.
export default defineConfig({
  base: "/panem-system/",
  plugins: [react(), tailwindcss()],
});

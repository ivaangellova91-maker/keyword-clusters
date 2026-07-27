import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // During local dev, forward /api to Vercel dev server if you run `vercel dev`.
});

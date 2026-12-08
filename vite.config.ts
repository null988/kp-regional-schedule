import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export const config = defineConfig({
  base: "/kp-regional-schedule/",
  plugins: [react()],
});

export default config;

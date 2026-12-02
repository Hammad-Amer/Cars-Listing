import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // During development, send API calls and photo requests to the Express
    // server on port 5000. The browser only ever talks to Vite, so there are
    // no cross-origin (CORS) problems.
    proxy: {
      "/api": "http://localhost:5000",
      "/uploads": "http://localhost:5000",
    },
  },
});

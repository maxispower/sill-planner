import { defineConfig } from "@neon/config/v1";

// Sill backend: Neon Auth for sign-in, one Function for planner sync and licence checks.
export default defineConfig({
  auth: true,
  functions: {
    sync: {
      name: "sill sync",
      source: "src/index.ts",
      env: {
        // Comma-separated web origins allowed to call the API (the app's addresses).
        ALLOWED_ORIGINS: {
          value:
            process.env.ALLOWED_ORIGINS ??
            "http://localhost:3200,http://127.0.0.1:3200,http://localhost:3300,http://127.0.0.1:3300",
          required: true,
        },
      },
    },
  },
});

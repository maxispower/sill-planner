import type { NextConfig } from "next";

/* Static export: the whole app is plain files, so the service worker can precache all of it
   and Sill opens with no network at all. Data lives in IndexedDB on the device. */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;

import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sill",
    short_name: "Sill",
    description: "A calm planner where your habits grow on a windowsill.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5ede3",
    theme_color: "#f5ede3",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

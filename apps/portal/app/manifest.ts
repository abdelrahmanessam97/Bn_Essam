import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Admin Studio",
    short_name: "Studio",
    start_url: "/",
    display: "standalone",
    background_color: "#09090B",
    theme_color: "#8B5CF6",
    icons: [
      { src: "/icons/16", sizes: "16x16", type: "image/png" },
      { src: "/icons/32", sizes: "32x32", type: "image/png" },
      { src: "/icons/48", sizes: "48x48", type: "image/png" },
      { src: "/icon", sizes: "192x192", type: "image/png" },
    ],
  };
}

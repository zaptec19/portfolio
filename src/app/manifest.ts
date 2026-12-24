import type { MetadataRoute } from "next";
import { dict } from "@/dictionaries";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: dict.site.title,
    short_name: dict.site.name,
    description: dict.site.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}

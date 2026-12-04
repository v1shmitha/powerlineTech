import type { MetadataRoute } from "next"
import { storeConfig } from "@/engine/lib/config"

// Web app manifest: lets phones "Add to Home Screen" with the PowerLine icon.
// Favicons (app/favicon.ico, app/icon.svg) and the iOS icon (app/apple-icon.png)
// are picked up automatically by Next.js from the app folder.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: storeConfig.name,
    short_name: "PowerLine",
    description: "Laptops, desktops, components and accessories, delivered across Sri Lanka.",
    start_url: "/",
    display: "standalone",
    background_color: "#121417",
    theme_color: "#121417",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}

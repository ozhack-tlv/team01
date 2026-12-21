import type { MetadataRoute } from "next";

// Makes the site installable on a phone's home screen (opens full-screen like an app).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NearMe+",
    short_name: "NearMe+",
    description: "כל מי שאתם צריכים, במרחק הליכה: מורים, מאמנים ועוזרים מהשכונה",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "he",
    dir: "rtl",
    background_color: "#f5f3ff",
    theme_color: "#6d28d9",
    icons: [
      { src: "/icon-192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}

import type { MetadataRoute } from "next";

// Lets families add Catalyst to the home screen like an app. Opening it with no signal shows the
// quizzes saved on the phone.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Catalyst",
    short_name: "Catalyst",
    description: "5 minutes a day. Keep your streak lit.",
    start_url: "/student",
    display: "standalone",
    background_color: "#F4F2FF",
    theme_color: "#4B3FD6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

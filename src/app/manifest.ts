import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Panesar Gym (Unisex Gym)",
    short_name: "Panesar Gym",
    description:
      "4.8-star rated Unisex Gym near GNDU RC, Ladhewali Road, Jalandhar with Gate QR attendance, custom workouts, and diet plans.",
    start_url: "/",
    display: "standalone",
    background_color: "#0E0E11",
    theme_color: "#0E0E11",
    icons: [
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}

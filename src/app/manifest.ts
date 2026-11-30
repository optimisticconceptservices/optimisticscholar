import type { MetadataRoute } from "next";

/** Lets phones "Add to Home Screen" with the right name, icon and colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Optimistic Scholar",
    short_name: "Opt. Scholar",
    description: "Verified scholarships, research grants, academic opportunities and guides.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#071B67",
    icons: [{ src: "/icon.png", sizes: "256x256", type: "image/png", purpose: "any" }],
  };
}

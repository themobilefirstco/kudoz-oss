import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@kudoz/shared"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "store.storeimages.cdn-apple.com" },
      { protocol: "https", hostname: "m.media-amazon.com" },
      { protocol: "https", hostname: "storage.googleapis.com" },
      { protocol: "https", hostname: "cdn.shopify.com" },
      // Add your Supabase project hostname here:
      // { protocol: "https", hostname: "your-project.supabase.co" },
    ],
  },
};

export default nextConfig;

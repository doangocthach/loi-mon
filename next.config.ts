import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Sample photos come from Unsplash; user uploads from Vercel Blob (src/lib/storage.ts).
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async redirects() {
    // The feed was called "Nhật ký" before it became "Khám phá".
    return [{ source: "/nhat-ky", destination: "/kham-pha", permanent: true }];
  },
};

export default nextConfig;

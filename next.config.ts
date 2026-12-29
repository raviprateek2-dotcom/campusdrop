import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "campusdrop-v5-ten.vercel.app",
      },
    ],
  },
  serverExternalPackages: ["@electric-sql/pglite", "pino", "pg", "bullmq"],
};

export default nextConfig;

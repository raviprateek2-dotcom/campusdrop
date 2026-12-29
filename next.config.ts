import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["@electric-sql/pglite", "pino", "pg", "bullmq"],
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Browser tetap memeriksa /favicon.ico otomatis; arahkan ke logo BINUS (app/icon.png)
  // agar tidak 404 setelah favicon bawaan Next.js dihapus.
  rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon.png" }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

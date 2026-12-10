import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@harry-potter-cafe/contracts",
    "@harry-potter-cafe/database-types",
  ],
  cacheComponents: true,
  partialPrefetching: true,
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

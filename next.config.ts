import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      {
        source: "/service/google-takeout",
        destination: "/company/google",
        permanent: true,
      },
      {
        source: "/service/apple-icloud",
        destination: "/company/apple",
        permanent: true,
      },
      {
        source: "/company/alphabet",
        destination: "/company/google",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

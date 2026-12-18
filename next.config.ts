import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // the MySQL driver runs on the server only and should not be bundled
  serverExternalPackages: ["mysql2"],
  images: {
    // Add your CDN host here if you later serve product photos remotely with next/image
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;

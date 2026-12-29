import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloudflare charges for resizing past a monthly allowance, and these
  // pictures are small already.
  images: { unoptimized: true },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Server Actions default to a 1 MB request body, which rejects (413)
      // most phone photos sent through the image-upload actions — notably
      // the public stray-cat report form. 4mb stays under Vercel's hard
      // 4.5 MB request-body cap; clients also downscale photos before
      // sending (see src/lib/compress-image.ts), so this is headroom.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;

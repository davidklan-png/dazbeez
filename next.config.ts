import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      // OpenNext leaves ":path*" literal when the match is empty, so "/" needs its own rule.
      {
        source: "/",
        has: [{ type: "host", value: "www.dazbeez.com" }],
        destination: "https://dazbeez.com/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.dazbeez.com" }],
        destination: "https://dazbeez.com/:path*",
        permanent: true,
      },
      {
        source: "/inquiry",
        destination: "/contact",
        permanent: true,
      },
      {
        source: "/case-studies/ceremony-scripts",
        destination: "/case-studies",
        permanent: true,
      },
      {
        source: "/case-studies/japanese-tax-expert",
        destination: "/services/ai",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/receipts/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default function config(phase: string): NextConfig {
  // Builds need local bindings, without opening an authenticated remote preview.
  initOpenNextCloudflareForDev({ remoteBindings: phase !== PHASE_PRODUCTION_BUILD });
  return nextConfig;
}

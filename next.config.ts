import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=1 builds a fully static site into ./out for static hosts
 * (Cloudflare Pages, GitHub Pages, Netlify). Without it the app builds for
 * a Node/Vercel runtime with Next image optimization.
 */
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  // PPR (cacheComponents) is not allowed with output: "export".
  cacheComponents: !staticExport,
  partialPrefetching: !staticExport,
  // Client flag for the live status UI (src/lib/status): the static export has no /api/status.
  env: { NEXT_PUBLIC_STATUS_PROBE: staticExport ? "0" : "1" },
  ...(staticExport && {
    output: "export",
    trailingSlash: true,
    images: { unoptimized: true },
    // Request-time route handlers (src/app/api/**/route.ts) cannot be exported, so the static build
    // only picks up .tsx routes. Every page / layout here is .tsx; keep route handlers in .ts.
    pageExtensions: ["tsx", "jsx"],
  }),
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

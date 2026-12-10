import type { NextConfig } from "next";

// The host of APP_URL when it isn't localhost: a tunnel (cloudflared, ngrok) that gives Slack and PostHog a public
// https address for a copy running on a laptop. Next.js only serves its dev scripts to origins listed here.
const appHost = (() => {
  try {
    const host = new URL(process.env.APP_URL ?? "").hostname;
    return host && host !== "localhost" ? [host] : [];
  } catch {
    return [];
  }
})();

const nextConfig: NextConfig = {
  // Dev only: the app on http://127.0.0.1 too, a second cookie jar for trying the demo as a signed-out visitor.
  allowedDevOrigins: ["127.0.0.1", ...appHost],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Inter for Marver frame screenshots (lib/marver/shot) is read from node_modules at runtime, so ship it with every function.
  outputFileTracingIncludes: {
    "/**": [
      "./node_modules/@fontsource/inter/files/inter-latin-400-normal.woff",
      "./node_modules/@fontsource/inter/files/inter-latin-600-normal.woff",
      "./node_modules/@fontsource/inter/files/inter-latin-700-normal.woff",
    ],
  },
  // Private checkouts cloned into .local-repos for local development (docs/self-hosting.md) never go
  // into a function's trace, so a local or prebuilt build can't ship them. "*" matches every route (and next-server).
  outputFileTracingExcludes: {
    "*": [".local-repos/**"],
  },
  // "Sources" became "Add feedback"; Slack messages and old links still point at /sources.
  async redirects() {
    return [
      { source: "/sources", destination: "/feedback", permanent: true },
      { source: "/sources/:id", destination: "/feedback/:id", permanent: true },
      // "Projects" became "Work".
      { source: "/:org/:app/projects", destination: "/:org/:app/work", permanent: true },
      // The public demo's sample app was Celeste (astrology) and is now Pacely (running); old links land on Pacely's Desk.
      { source: "/demo/celeste", destination: "/demo/pacely", permanent: false },
      { source: "/demo/celeste/:path*", destination: "/demo/pacely", permanent: false },
    ];
  },
};

export default nextConfig;

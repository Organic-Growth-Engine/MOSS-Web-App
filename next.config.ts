import type { NextConfig } from "next";

// Where End-Services' app API runs. Proxying /api/v1 keeps the login cookie on this origin.
const apiOrigin = process.env.API_ORIGIN ?? "http://127.0.0.1:8090";

// The posting gateway sends no CORS headers, so the browser reaches it through here. It has no login
// either: anyone who can open this app can publish, so only the routes in use are proxied, and only when on.
const gatewayOrigin = process.env.GATEWAY_ORIGIN ?? "http://127.0.0.1:8000";
const gatewayRoutes = ["1", "true"].includes(process.env.NEXT_PUBLIC_USE_GATEWAY ?? "")
  ? ["/platform", "/health/:platform", "/metadata/gen", "/post/x", "/post/instagram", "/post/facebook"]
  : [];

const nextConfig: NextConfig = {
  rewrites: async () => [
    { source: "/api/v1/:path*", destination: `${apiOrigin}/api/v1/:path*` },
    ...gatewayRoutes.map((route) => ({ source: `/gateway${route}`, destination: `${gatewayOrigin}${route}` })),
  ],
  experimental: {
    // AI captions come from a local model, which can take longer than the default 30 s.
    proxyTimeout: 180_000,
    // Uploads go through the proxy; the API accepts images up to 20 MB (default here: 10 MB).
    proxyClientMaxBodySize: "21mb",
  },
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

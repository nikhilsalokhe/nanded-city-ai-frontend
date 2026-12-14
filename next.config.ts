import type { NextConfig } from "next";

/**
 * The browser talks only to this Next.js origin. `/api/*` is proxied to the FastAPI backend, so the
 * session cookie is first-party (HTTP-only, SameSite) and the backend URL never reaches the browser.
 */
// BACKEND_URL (set in Render or .env.local) wins; otherwise production builds use the Render backend
// and `npm run dev` uses the local one.
const DEFAULT_BACKEND =
  process.env.NODE_ENV === "production" ? "https://nanded-ai-backend.onrender.com" : "http://localhost:8000";
const BACKEND_URL = (process.env.BACKEND_URL || DEFAULT_BACKEND).replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // Microphone only for this site (voice input); camera and location never.
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

// Where the Express API runs. The browser always calls same-origin /api/* (so the session
// cookie is first-party on www.mirasha.in); Next forwards those requests here.
const BACKEND_URL = process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

// Google Analytics is only loaded when an admin has entered an ID under Settings (lib/track.ts).
// What a page may load and who may show it. Photos and videos may come from any https address, because admins can
// paste links; scripts only from this website, and forms and requests go nowhere else.
const dev = process.env.NODE_ENV === "development";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com${dev ? " ws:" : ""}`,
  "worker-src 'self' blob:",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.instagram.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // the API sends its own
  headers: () => [{ source: "/((?!api/).*)", headers: SECURITY_HEADERS }],
  experimental: {
    agentFeedback: true,
    // admin uploads (product photos, reel videos) pass through the /api proxy - matches the API's 80 MB limit
    proxyClientMaxBodySize: "80mb",
  },
  cacheComponents: true,
  // These read a page once, without running its scripts, so its title and description have to be there from the
  // start. This replaces the built-in list (next/dist/shared/lib/router/utils/html-bots), repeated here with the AI assistants added.
  htmlLimitedBots:
    /[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|PerplexityBot|Perplexity-User|Amazonbot|meta-external|DuckAssistBot|MistralAI|CCBot/i,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` },
      // earlier orders and carts remember the address of the old photo. Only used when that file is gone.
      { source: "/products/:photo([a-z0-9-]+\\.jpg)", destination: "/products/white/:photo" },
    ];
  },
};

export default nextConfig;

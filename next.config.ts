import type { NextConfig } from "next";

// Where the Express API runs. The browser always calls same-origin /api/* (so the session
// cookie is first-party on www.mirasha.in); Next forwards those requests here.
const BACKEND_URL = process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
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
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;

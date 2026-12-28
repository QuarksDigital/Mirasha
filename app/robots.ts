import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

// Assistants that answer with links to shops. Everyone else follows the "*" rule, which says the same;
// they are named so it is clear they are welcome.
const AI = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", // ChatGPT
  "ClaudeBot", "Claude-SearchBot", "Claude-User", // Claude
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot-Extended", "Amazonbot", "meta-externalagent", "DuckAssistBot", "MistralAI-User", "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  // The admin panel lives at a secret path that is intentionally NOT listed here.
  const rule = {
    allow: ["/", "/api/uploads/"], // uploads: product photos added in the admin panel, needed for image search
    disallow: ["/api/", "/account", "/checkout", "/cart", "/login", "/search-index"],
  };
  return {
    rules: [{ userAgent: "*", ...rule }, { userAgent: AI, ...rule }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

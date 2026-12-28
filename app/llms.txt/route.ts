import { shortGuide } from "@/lib/llms";

/** A short guide to the shop for AI assistants (ChatGPT, Claude, Perplexity...). */
export async function GET() {
  return new Response(await shortGuide(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

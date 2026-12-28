import { fullGuide } from "@/lib/llms";

/** Everything about every product, answer and article, for AI assistants. */
export async function GET() {
  return new Response(await fullGuide(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

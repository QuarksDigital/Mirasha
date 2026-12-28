const ALLOWED = new Set(["p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "strong", "b", "em", "i", "u", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "hr", "a"]);

/** Keeps the plain formatting of a text written in the store's editor and drops everything else (scripts, styles, attributes). */
export function cleanHtml(html: string): string {
  // every pattern has an end or a limit, so a broken text can't keep the server busy
  const text = html.replace(/<!--[\s\S]*?(-->|$)/g, "").replace(/<(script|style|iframe|object|svg|math|template|noscript)\b[\s\S]*?(<\/\1\s*>|$)/gi, "");
  let out = "";
  let last = 0;
  for (const m of text.matchAll(/<(\/?)([a-z][a-z0-9]*)\b((?:"[^"]{0,2000}"|'[^']{0,2000}'|[^'"<>]){0,1000})>/gi)) {
    out += text.slice(last, m.index).replace(/</g, "&lt;");
    last = m.index + m[0].length;
    const tag = m[2].toLowerCase();
    if (!ALLOWED.has(tag)) continue;
    const href = tag === "a" && !m[1] ? /\bhref\s*=\s*["']?((?:https?:\/\/|mailto:|tel:|\/(?![\/\\]))[^"'\s>]*)/i.exec(m[3])?.[1] : undefined;
    out += m[1] ? `</${tag}>` : href ? `<a href="${href.replace(/[<>"]/g, "")}">` : `<${tag}>`;
  }
  return out + text.slice(last).replace(/</g, "&lt;");
}

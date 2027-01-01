const ALLOWED = new Set(["p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "strong", "b", "em", "i", "u", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "hr", "a"]);

/** Text pasted into the editor as loose lines (one <div> each): paragraphs, and lists from lines that start with a dash. */
function looseLines(html: string) {
  if (!/<div\b/i.test(html) || /<(p|ul|ol|table|h[1-6])\b/i.test(html)) return html;
  let inList = false;
  const out: string[] = [];
  for (const part of html.split(/<\/?div\b[^<>]{0,1000}>|<br\b[^<>]{0,100}>/i)) {
    const line = part.trim();
    if (!line) continue;
    const item = /^[-•]\s+/.test(line);
    if (item !== inList) out.push(item ? "<ul>" : "</ul>");
    inList = item;
    out.push(item ? `<li>${line.replace(/^[-•]\s+/, "")}</li>` : `<p>${line}</p>`);
  }
  if (inList) out.push("</ul>");
  return out.join("");
}

/** Keeps the plain formatting of a text written in the store's editor and drops everything else (scripts, styles, attributes). */
export function cleanHtml(html: string): string {
  // every pattern has an end or a limit, so a broken text can't keep the server busy
  const text = looseLines(html.replace(/<!--[\s\S]*?(-->|$)/g, "").replace(/<(script|style|iframe|object|svg|math|template|noscript)\b[\s\S]*?(<\/\1\s*>|$)/gi, ""));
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

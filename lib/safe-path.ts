/**
 * An address given in a link (such as /login?next=...) or by the assistant, only if it stays on this website.
 * Browsers read "//x", "/\x" and "/<tab>/x" as another website, so those are refused.
 */
export function safePath(path: string | null | undefined): string | null {
  if (!path?.startsWith("/") || /[\\\u0000-\u0020]/.test(path)) return null;
  try {
    const url = new URL(path, "https://here.invalid");
    return url.origin === "https://here.invalid" && !url.pathname.startsWith("//") ? path : null;
  } catch {
    return null;
  }
}

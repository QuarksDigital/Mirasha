"use client";

import { useEdit } from "./EditProvider";

type Tag = "span" | "p" | "h1" | "h2" | "h3" | "div" | "li" | "blockquote";

/**
 * Editable site text. `k` is a stable key ("home.stats.0.label"), `d` the default copy.
 * Outside edit mode it renders plain text; in edit mode it's editable in place with a pencil
 * marker, and the change is held until the admin bar's Save.
 */
export function T({ k, d, as: Tag = "span", className, multiline = false }: { k: string; d: string; as?: Tag; className?: string; multiline?: boolean }) {
  const { editing, value, change, pending, version } = useEdit();
  const text = String(value(k, d) ?? "");
  const cls = [className, multiline ? "whitespace-pre-line" : ""].filter(Boolean).join(" ") || undefined;

  if (!editing) return <Tag className={cls}>{text}</Tag>;

  return (
    <Tag
      key={`${k}:${version}`}
      className={[cls, "cms-text", k in pending ? "cms-dirty" : ""].filter(Boolean).join(" ")}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      title={`Edit text (${k})`}
      data-lenis-prevent
      // inside links/buttons: edit instead of navigating
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter" && !multiline) {
          e.preventDefault();
          e.currentTarget.blur();
        }
        if (e.key === "Escape") {
          e.currentTarget.textContent = text;
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        const next = (e.currentTarget.innerText ?? "").replace(/\u00a0/g, " ").trim();
        // an emptied field goes back to the default
        change(k, next === "" ? d : next);
      }}
    >
      {text}
    </Tag>
  );
}

/** Read an editable value without rendering text (e.g. an image URL or a link). */
export function useContentValue<V>(k: string, d: V): V {
  return useEdit().value(k, d);
}

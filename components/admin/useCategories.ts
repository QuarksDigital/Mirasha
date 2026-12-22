"use client";

import { useEffect, useState } from "react";
import { getJSON } from "@/lib/client-api";
import type { Field } from "./schemas";

export interface Option {
  value: string;
  label: string;
}

/** Categories as they are now (they can be added in Shopify), for the product editors. */
export function useCategories(needed: boolean): Option[] {
  const [options, setOptions] = useState<Option[]>([]);
  useEffect(() => {
    if (!needed) return;
    getJSON<{ items: { slug: string; name: string; order?: number; removed?: boolean }[] }>("/admin/categories")
      .then((r) => setOptions(r.items.filter((c) => c.slug !== "home-screen" && !c.removed).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((c) => ({ value: c.slug, label: c.name }))))
      .catch(() => {});
  }, [needed]);
  return options;
}

export const optionsOf = (field: Field, categories: Option[]): Option[] => (field.source === "categories" ? categories : (field.options ?? []).map((o) => ({ value: o, label: o })));

/** The current value stays selectable even when it isn't in the list any more. */
export const withCurrent = (options: Option[], value: unknown): Option[] => (value && !options.some((o) => o.value === value) ? [...options, { value: String(value), label: String(value) }] : options);

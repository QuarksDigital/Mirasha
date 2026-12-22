"use client";

import { useEffect, useState } from "react";

export const SEARCH_PAUSE_MS = 1500;

/** The text once typing has paused; clearing the box, or `now()` (Enter), takes effect at once. */
export function useTypingPause(text: string): { settled: string; waiting: boolean; now: () => void } {
  const [settled, setSettled] = useState(text);
  if (!text && settled) setSettled("");
  useEffect(() => {
    const t = setTimeout(() => setSettled(text), SEARCH_PAUSE_MS);
    return () => clearTimeout(t);
  }, [text]);
  return { settled, waiting: settled !== text, now: () => setSettled(text) };
}

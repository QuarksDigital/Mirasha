/*
 * Messages for the whole site, always in the same colours: green worked, red failed, amber needs
 * care, blue is information. `toast` shows a short note, `ask` replaces the browser's confirm box.
 * components/ui/Feedback.tsx draws them; components/ui/Notice.tsx is the same thing inside a page.
 */
export type Tone = "success" | "error" | "warning" | "info";
export type Toast = { id: number; tone: Tone; text: string; leaving?: boolean };
export type Question = { title: string; text?: string; yes: string; no: string; danger: boolean; answer: (ok: boolean) => void };

type State = { toasts: Toast[]; question: Question | null };
export const EMPTY: State = { toasts: [], question: null };
let state = EMPTY;
let last = 0;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export const feedback = {
  get: () => state,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  /** slides it out, then takes it away */
  dismiss: (id: number) => {
    set({ toasts: state.toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)) });
    setTimeout(() => set({ toasts: state.toasts.filter((t) => t.id !== id) }), 200);
  },
};

function show(tone: Tone, text: string) {
  const id = ++last;
  // the same message twice is shown once; at most three at a time
  set({ toasts: [...state.toasts.filter((t) => t.text !== text), { id, tone, text }].slice(-3) });
  setTimeout(() => feedback.dismiss(id), tone === "success" || tone === "info" ? 3500 : 7000);
}
export const toast = {
  success: (text: string) => show("success", text),
  error: (text: string) => show("error", text),
  warning: (text: string) => show("warning", text),
  info: (text: string) => show("info", text),
};

/** Asks before doing something; resolves to true when they agree. */
export function ask({ title, text, yes = "Yes", no = "Cancel", danger = false }: { title: string; text?: string; yes?: string; no?: string; danger?: boolean }): Promise<boolean> {
  state.question?.answer(false);
  return new Promise((resolve) =>
    set({
      question: {
        title, text, yes, no, danger,
        answer: (ok) => {
          set({ question: null });
          resolve(ok);
        },
      },
    })
  );
}

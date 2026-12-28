"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getJSON, patchJSON, postJSON } from "@/lib/client-api";
import Notice from "@/components/ui/Notice";
import { toast } from "@/lib/feedback";

interface Summary {
  phone: string;
  name: string;
  lastAt: string;
  unread: number;
  human: boolean;
  last: string;
}
interface Chat extends Summary {
  canReply: boolean;
  messages: { id?: string; from: "customer" | "bot" | "team"; by?: string; text: string; at: string; options?: string[] }[];
}
interface List {
  enabled: boolean;
  missing: string[];
  unread: number;
  chats: Summary[];
}

const REFRESH_MS = 10_000;
const time = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** The shop's WhatsApp chats: what customers asked, what the bot said, and a box to answer them yourself. */
export default function WhatsAppChats() {
  const [list, setList] = useState<List | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const wanted = useRef<string | null>(null); // an answer for a chat that is no longer open is dropped

  const load = useCallback(async () => {
    try {
      if (wanted.current) {
        const phone = wanted.current;
        const r = await getJSON<{ chat: Chat }>(`/admin/whatsapp/${phone}`);
        if (wanted.current === phone) setChat(r.chat);
      }
      setList(await getJSON<List>("/admin/whatsapp"));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => document.visibilityState === "visible" && load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const count = chat?.messages.length ?? 0;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [open, count]);

  const choose = (phone: string | null) => {
    wanted.current = phone;
    setOpen(phone);
    setChat(null);
    setText("");
    load();
  };

  const run = async (work: () => Promise<{ chat: Chat }>, good: string) => {
    setBusy(true);
    try {
      setChat((await work()).chat);
      toast.success(good);
      void load();
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!open || !text.trim() || busy) return;
    if (await run(() => postJSON(`/admin/whatsapp/${open}/reply`, { text }), "Sent")) setText("");
  };

  if (error && !list) return <Notice tone="error">{error}</Notice>;
  if (!list) return <p className="text-sm text-muted">Loading...</p>;

  return (
    <div className="space-y-5">
      {!list.enabled && (
        <Notice tone="warning">
          WhatsApp isn&apos;t connected yet. Add these settings on the server that runs the API: {list.missing.join(", ")}. The steps are in the handoff guide, section &quot;WhatsApp bot&quot;.
        </Notice>
      )}
      <p className="max-w-3xl text-sm text-muted">
        The bot answers customers by itself with a menu and typed answers. When someone asks for a person, or you write here, the bot stays quiet in that chat for 24 hours.
      </p>
      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <ul className={`max-h-[70svh] overflow-y-auto rounded-2xl border border-line/70 bg-white ${open ? "max-lg:hidden" : ""}`} aria-label="Chats">
          {list.chats.length === 0 && <li className="p-5 text-sm text-muted">No chats yet.</li>}
          {list.chats.map((c) => (
            <li key={c.phone} className="border-b border-line/60 last:border-b-0">
              <button type="button" onClick={() => choose(c.phone)} aria-current={open === c.phone} className={`block w-full px-4 py-3 text-left transition-colors hover:bg-bone ${open === c.phone ? "bg-bone" : ""}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold">{c.name || `+${c.phone}`}</span>
                  <span className="shrink-0 text-[11px] text-muted">{time(c.lastAt)}</span>
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-3">
                  <span className="truncate text-xs text-muted">{c.last}</span>
                  {c.unread > 0 ? (
                    <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[11px] font-medium text-white">{c.unread} new</span>
                  ) : (
                    c.human && <span className="shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-medium text-gold">Team</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {open ? (
          <section className="flex h-[70svh] flex-col rounded-2xl border border-line/70 bg-white" aria-label="Chat">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 px-5 py-3">
              <div className="min-w-0">
                <button type="button" onClick={() => choose(null)} className="link text-xs lg:hidden">
                  All chats
                </button>
                <p className="truncate font-semibold">{chat?.name || `+${open}`}</p>
                <p className="text-xs text-muted">
                  +{open}
                  {chat && ` · ${chat.human ? "the team is answering" : "the bot is answering"}`}
                </p>
              </div>
              {chat && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => patchJSON(`/admin/whatsapp/${open}`, { human: !chat.human }), chat.human ? "The bot answers this chat again" : "The bot is quiet in this chat for 24 hours")}
                  className="btn btn-ghost !h-9 text-sm"
                >
                  {chat.human ? "Give back to the bot" : "Take over"}
                </button>
              )}
            </header>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-bone/60 px-5 py-4">
              {!chat && <p className="text-sm text-muted">Loading...</p>}
              {chat?.messages.map((m, i) => (
                <div key={m.id ?? i} className={`flex ${m.from === "customer" ? "" : "justify-end"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.from === "customer" ? "bg-white" : m.from === "team" ? "bg-brand text-white" : "border border-line/70 bg-gold-soft/60"}`}>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    {m.options && <p className="mt-1 text-xs opacity-70">Options: {m.options.join(", ")}</p>}
                    <p className="mt-1 text-[11px] opacity-60">
                      {m.from === "customer" ? "Customer" : m.from === "team" ? "Team" : "Bot"} · {time(m.at)}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={end} />
            </div>
            <form onSubmit={send} className="border-t border-line/70 p-4">
              {chat && !chat.canReply ? (
                <Notice tone="info">WhatsApp only allows an answer within 24 hours of the customer&apos;s last message. You can write again once they do.</Notice>
              ) : (
                <div className="flex items-end gap-3">
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
                    }}
                    rows={2}
                    maxLength={4000}
                    aria-label="Your answer"
                    placeholder="Write an answer"
                    className="field !h-auto min-w-0 flex-1 resize-none py-2.5"
                  />
                  <button type="submit" disabled={busy || !chat || !text.trim() || !list.enabled} className="btn btn-brand">
                    Send
                  </button>
                </div>
              )}
            </form>
          </section>
        ) : (
          <div className="hidden items-center justify-center rounded-2xl border border-dashed border-line text-sm text-muted lg:flex">Choose a chat to read it.</div>
        )}
      </div>
    </div>
  );
}

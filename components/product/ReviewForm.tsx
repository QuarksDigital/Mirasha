"use client";

import { useEffect, useId, useRef, useState } from "react";
import Field from "@/components/ui/Field";
import Notice from "@/components/ui/Notice";
import { postJSON } from "@/lib/client-api";
import { toast } from "@/lib/feedback";
import type { MyReview } from "@/lib/my-reviews";
import { uploadReviewPhoto } from "@/lib/photo";

const MAX = 5;
const WORDS = ["", "Very bad", "Not good", "Okay", "Good", "Excellent"];
type Photo = { src: string; file?: File };

/** Stars, a comment and photos. Everything but the stars is optional. */
export default function ReviewForm({ slug, name, review, onSaved, onCancel }: { slug: string; name: string; review?: MyReview; onSaved: (r: MyReview) => void; onCancel?: () => void }) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [over, setOver] = useState(0);
  const [photos, setPhotos] = useState<Photo[]>((review?.images ?? []).map((src) => ({ src })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previews = useRef<string[]>([]);
  const group = useId();
  const shown = over || rating;

  useEffect(() => {
    const made = previews.current;
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function add(files: File[]) {
    const pictures = files.filter((f) => f.type.startsWith("image/"));
    const room = MAX - photos.length;
    setError(pictures.length < files.length ? "Only photos can be added." : pictures.length > room ? `You can add up to ${MAX} photos.` : null);
    setPhotos([
      ...photos,
      ...pictures.slice(0, room).map((file) => {
        const src = URL.createObjectURL(file);
        previews.current.push(src);
        return { src, file };
      }),
    ]);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!rating) return setError("Please choose 1 to 5 stars.");
    setBusy(true);
    setError(null);
    try {
      const images: string[] = [];
      const kept = [...photos];
      for (const [i, p] of photos.entries()) {
        const url = p.file ? await uploadReviewPhoto(p.file) : p.src;
        images.push(url);
        kept[i] = { src: url }; // if a later step fails, trying again doesn't upload it twice
        setPhotos([...kept]);
      }
      const r = await postJSON<{ review: MyReview }>("/account/reviews", { slug, rating, title: f.get("title"), text: f.get("text"), images });
      toast.success("Thank you! Your review is saved.");
      onSaved(r.review);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-bone p-5 print:hidden">
      <fieldset>
        <legend className="text-sm text-muted">Your rating of {name}</legend>
        <div className="mt-1 flex items-center gap-1" onMouseLeave={() => setOver(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} onMouseEnter={() => setOver(n)} className={`cursor-pointer text-3xl leading-none transition-colors has-focus-visible:outline-2 ${n <= shown ? "text-[#e08a00]" : "text-line"}`}>
              <input type="radio" name={group} value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} star${n > 1 ? "s" : ""}`} />
              <span aria-hidden>★</span>
            </label>
          ))}
          <span className="ml-2 text-sm font-medium">{WORDS[shown]}</span>
        </div>
      </fieldset>
      <Field name="title" label="Title (optional)" maxLength={120} defaultValue={review?.title} />
      <label className="flex flex-col gap-2 text-sm text-muted">
        Your comment (optional)
        <textarea name="text" maxLength={2000} rows={4} defaultValue={review?.text} placeholder="What did you like or not like? How did you use it?" className="field !h-auto py-3 text-ink" />
      </label>
      <div>
        <p className="text-sm text-muted">Photos (optional, up to {MAX})</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {photos.map((p, i) => (
            <div key={p.src} className="relative h-20 w-20 overflow-hidden rounded-xl bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local preview or an uploaded file */}
              <img src={p.src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" disabled={busy} onClick={() => setPhotos(photos.filter((_, n) => n !== i))} aria-label={`Remove photo ${i + 1}`} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-xs text-white">
                ✕
              </button>
            </div>
          ))}
          {photos.length < MAX && (
            <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-muted/50 bg-white text-xs text-muted hover:border-brand hover:text-brand has-focus-visible:outline-2">
              <span className="text-2xl leading-none" aria-hidden>+</span>
              Add photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={busy}
                className="sr-only"
                onChange={(e) => {
                  add([...(e.target.files ?? [])]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>
      <p className="text-xs text-muted">Your first name, stars, comment and photos will be visible to everyone.</p>
      {error && <Notice>{error}</Notice>}
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className="btn btn-brand !h-11">
          {busy ? "Saving…" : review ? "Save changes" : "Post review"}
        </button>
        {onCancel && (
          <button type="button" disabled={busy} onClick={onCancel} className="btn btn-ghost !h-11">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

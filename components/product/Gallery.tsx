"use client";

import { useState } from "react";
import Image from "next/image";
import { isUploaded } from "@/lib/upload";

/** The main photo with thumbnails of all the others: below it on phones, beside it on wide screens. */
export default function Gallery({ images, name, children }: { images: string[]; name: string; children?: React.ReactNode }) {
  const [at, setAt] = useState(0);
  const src = images[at] ?? images[0];
  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse">
      <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-[28px] bg-bone md:rounded-[36px] lg:aspect-[5/6] lg:max-h-[calc(100svh-var(--nav)-4rem)]">
        <Image key={src} src={src} unoptimized={isUploaded(src)} alt={at ? `${name}, photo ${at + 1}` : name} fill preload={at === 0} sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
        {children}
      </div>
      {images.length > 1 && (
        <ul className="flex gap-2.5 overflow-auto p-0.5 lg:max-h-[calc(100svh-var(--nav)-4rem)] lg:flex-col" aria-label="More photos" data-lenis-prevent>
          {images.map((img, i) => (
            <li key={img + i} className="shrink-0">
              <button type="button" onClick={() => setAt(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === at} className={`relative block h-20 w-[4.2rem] overflow-hidden rounded-2xl bg-bone ${i === at ? "ring-2 ring-brand" : "opacity-75 hover:opacity-100"}`}>
                <Image src={img} unoptimized={isUploaded(img)} alt="" fill sizes="68px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

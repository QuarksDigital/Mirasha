"use client";

import Image from "next/image";
import { isUploaded } from "@/lib/upload";
import { ImageSlotButton } from "./EditButton";
import { useContentValue } from "./T";

/** A photo on a page that admins can replace in edit mode. The parent sets its size. */
export default function Photo({ k, d, alt, sizes, className = "" }: { k: string; d: string; alt: string; sizes: string; className?: string }) {
  const src = useContentValue<string>(k, "") || d;
  return (
    <div className={`relative overflow-hidden bg-bone ${className}`}>
      <Image src={src} unoptimized={isUploaded(src)} alt={alt} fill sizes={sizes} className="object-cover" />
      <ImageSlotButton k={k} label="Change photo" />
    </div>
  );
}

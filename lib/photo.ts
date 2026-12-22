const MAX_SIDE = 1600;

/**
 * Makes a phone photo small enough to upload quickly. Drawing it again also leaves out what the
 * camera hides in the file, such as the place it was taken.
 */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`"${file.name}" can't be opened. Please use a JPG, PNG or WebP photo.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // see-through pictures get a white background, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!blob) throw new Error("This photo couldn't be prepared. Please try another one.");
  return blob;
}

/** Uploads one photo for the signed-in customer's review; resolves to its address. */
export async function uploadReviewPhoto(file: File): Promise<string> {
  const res = await fetch("/api/account/review-photos", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: await shrink(file), credentials: "same-origin" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "The photo couldn't be uploaded. Please try again.");
  return data.url as string;
}

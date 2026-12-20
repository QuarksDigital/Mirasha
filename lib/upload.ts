/** Uploads an image or video for an admin; resolves to its URL (/api/uploads/<id>). */
export async function uploadFile(file: File): Promise<string> {
  const res = await fetch("/api/admin/uploads", {
    method: "POST",
    headers: { "Content-Type": file.type || "application/octet-stream", "X-Filename": encodeURIComponent(file.name) },
    body: file,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Upload failed (${res.status})`);
  return data.url as string;
}

/** next/image can't optimise files served by the API, so render those as-is. */
export const isUploaded = (src?: string) => Boolean(src && (src.startsWith("/api/") || /^https?:/.test(src)));

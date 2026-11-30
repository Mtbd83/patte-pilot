/**
 * Browser-only: downscales and re-encodes an image before it's sent to a
 * Server Action, so we never store multi-megabyte phone photos in Supabase
 * Storage (and stay well under the Server Action / Vercel request-body
 * limits — see next.config.ts).
 *
 * Output is JPEG, or PNG when `keepTransparency` is set and the source is a
 * PNG/WebP (e.g. a logo with a transparent background, which JPEG would
 * fill with black).
 *
 * Returns the original file untouched when it's already small, when it's a
 * GIF (re-encoding would drop the animation), when re-encoding wouldn't make
 * it smaller, or when the browser can't decode it — the server-side checks
 * in uploadImage still apply then.
 */
export async function compressImage(
  file: File,
  {
    maxDimension = 1600,
    quality = 0.8,
    keepTransparency = false,
    skipBelowBytes = 150 * 1024,
  }: { maxDimension?: number; quality?: number; keepTransparency?: boolean; skipBelowBytes?: number } = {},
): Promise<File> {
  if (file.type === "image/gif" || file.size <= skipBelowBytes) return file;

  try {
    // imageOrientation "from-image" applies the EXIF rotation, so portrait
    // phone photos don't come out sideways once the metadata is stripped.
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const asPng = keepTransparency && (file.type === "image/png" || file.type === "image/webp");
    const outputType = asPng ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outputType, quality));
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.${asPng ? "png" : "jpg"}`, { type: outputType });
  } catch {
    return file;
  }
}

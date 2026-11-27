/**
 * Prepares a camera/gallery photo for upload: honours EXIF rotation, scales the
 * longest side down to `maxSize`, and re-encodes as JPEG. Phone photos shrink
 * from several MB to ~100-200 KB, which is faster and uses fewer AI tokens.
 */

const MAX_INPUT_BYTES = 25 * 1024 * 1024;

export class ImagePrepError extends Error {}

export type PreparedImage = {
  base64: string;
  previewUrl: string;
  width: number;
  height: number;
  bytes: number;
};

export async function prepareImage(file: File, maxSize = 1024, quality = 0.85): Promise<PreparedImage> {
  if (!file.type.startsWith("image/")) throw new ImagePrepError("Please choose a photo.");
  if (file.size > MAX_INPUT_BYTES) throw new ImagePrepError("That photo is too large. Please choose a smaller one.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImagePrepError("This photo format can't be opened here. Try a JPEG or PNG.");
  }

  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new ImagePrepError("This browser can't process photos.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new ImagePrepError("The photo couldn't be processed. Please try another one.");

  const buffer = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < buffer.length; i += 0x8000) {
    binary += String.fromCharCode(...buffer.subarray(i, i + 0x8000));
  }

  return {
    base64: btoa(binary),
    previewUrl: URL.createObjectURL(blob),
    width,
    height,
    bytes: blob.size,
  };
}

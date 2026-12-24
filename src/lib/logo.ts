export const LOGO_TYPES = "image/png,image/jpeg,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;
const SIDE = 256;

/** Crops an uploaded image to a 256px square PNG in the browser. Nothing is uploaded anywhere. */
export async function readLogo(file: File): Promise<{ ok: true; logo: string } | { ok: false; error: string }> {
  if (!LOGO_TYPES.split(",").includes(file.type)) return { ok: false, error: "Choose a PNG, JPEG or WebP image" };
  if (file.size > MAX_BYTES) return { ok: false, error: "Choose an image smaller than 5 MB" };
  try {
    const image = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIDE;
    const edge = Math.min(image.width, image.height);
    canvas.getContext("2d")!.drawImage(image, (image.width - edge) / 2, (image.height - edge) / 2, edge, edge, 0, 0, SIDE, SIDE);
    image.close();
    return { ok: true, logo: canvas.toDataURL("image/png") };
  } catch {
    return { ok: false, error: "Unable to read this image. Choose a different file" };
  }
}

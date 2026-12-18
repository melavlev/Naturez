import "server-only";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/**
 * Normalises an uploaded photo: honours orientation, caps the long side at 1600px, re-encodes
 * as JPEG. sharp drops all metadata (EXIF, including GPS) unless asked to keep it.
 */
export async function normalisePhoto(input: Buffer): Promise<Buffer> {
  return sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}

/** 64-bit difference hash (dHash) as 16 hex characters, for near-duplicate checks. */
export async function differenceHash(input: Buffer): Promise<string> {
  const pixels = await sharp(input).grayscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let bits = "";
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      bits += pixels[row * 9 + col] > pixels[row * 9 + col + 1] ? "1" : "0";
    }
  }
  let hex = "";
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

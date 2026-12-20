/** The largest image a respondent can upload. */
export const maxImageBytes = 2 * 1024 * 1024;

export const imageTypes = {
  png: { contentType: "image/png", extension: "png" },
  jpeg: { contentType: "image/jpeg", extension: "jpg" },
  webp: { contentType: "image/webp", extension: "webp" },
} as const;

export type ImageKind = keyof typeof imageTypes;

const allowedContentTypes: string[] = Object.values(imageTypes).map(
  (type) => type.contentType,
);

function startsWith(bytes: Uint8Array, signature: number[], offset = 0) {
  return signature.every((value, index) => bytes[offset + index] === value);
}

/**
 * Works out what a file really is from its first bytes. The name and the type
 * a browser reports can be set to anything, so they are never trusted.
 */
export function detectImageKind(bytes: Uint8Array): ImageKind | null {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "png";
  }

  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";

  // WebP is a RIFF container: "RIFF", four size bytes, then "WEBP".
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "webp";
  }

  return null;
}

export type ImageCheck =
  { ok: true; kind: ImageKind } | { ok: false; error: string };

/** The server's check, on the real bytes of an uploaded file. */
export function checkImageBytes(bytes: Uint8Array): ImageCheck {
  if (bytes.length === 0) return { ok: false, error: "The file is empty" };

  if (bytes.length > maxImageBytes) {
    return { ok: false, error: "The image must be 2 MB or smaller" };
  }

  const kind = detectImageKind(bytes);

  return kind
    ? { ok: true, kind }
    : { ok: false, error: "Use a PNG, JPG or WebP image" };
}

/**
 * A quick check in the browser so people get an answer before uploading. The
 * server still checks the real bytes, so this is only a convenience.
 */
export function checkImageFile(file: {
  size: number;
  type: string;
}): string | null {
  if (file.size === 0) return "The file is empty";

  if (file.size > maxImageBytes) return "The image must be 2 MB or smaller";

  return allowedContentTypes.includes(file.type)
    ? null
    : "Use a PNG, JPG or WebP image";
}

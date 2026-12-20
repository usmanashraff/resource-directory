import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Where uploaded files live. Everything else talks to this interface, so the
 * folder on disk could be swapped for an object store without other changes.
 */
export type FileStorage = {
  /** Saves bytes under a new random name and returns that name. */
  save(bytes: Uint8Array, extension: string): Promise<string>;
  /** The bytes of a stored file, or null when there is none. */
  read(name: string): Promise<Buffer | null>;
  remove(name: string): Promise<void>;
};

/** A name this storage could have made: a random id and a known extension. */
export const storedNamePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;

function getUploadDir() {
  // On Railway this is a mounted volume, so files survive a redeploy.
  // The folder is only known at runtime, so keep the bundler from tracing it.
  return path.resolve(
    /* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? "./uploads",
  );
}

function getFilePath(name: string) {
  if (!storedNamePattern.test(name)) throw new Error("Invalid file name");

  return path.join(/* turbopackIgnore: true */ getUploadDir(), name);
}

export const storage: FileStorage = {
  async save(bytes, extension) {
    const name = `${randomUUID()}.${extension}`;

    await mkdir(getUploadDir(), { recursive: true });
    await writeFile(getFilePath(name), bytes);

    return name;
  },

  async read(name) {
    if (!storedNamePattern.test(name)) return null;

    try {
      return await readFile(getFilePath(name));
    } catch {
      return null;
    }
  },

  async remove(name) {
    await unlink(getFilePath(name)).catch(() => undefined);
  },
};

/** Shown for a resource that has no image of its own. */
export const defaultImageUrl = "/default-image.svg";

/** The address an image is served from, or the default when there is none. */
export function getImageUrl(storedName: string | null) {
  return storedName ? `/uploads/${storedName}` : defaultImageUrl;
}

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

/** Only plain generated names are ever served — no paths, no SVG. */
export const SAFE_NAME = /^[a-z0-9][a-z0-9-]{0,80}\.(jpg|jpeg|png|webp|gif|avif)$/;

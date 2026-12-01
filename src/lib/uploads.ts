// Upload rules shared by the browser (early checks) and the server (the real checks).
// No Node imports here.

export type UploadKind = "photo" | "gpx";

export const UPLOAD_RULES: Record<UploadKind, { maxBytes: number; types: Record<string, string> }> = {
  photo: {
    maxBytes: 10 * 1024 * 1024,
    types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" },
  },
  gpx: {
    maxBytes: 10 * 1024 * 1024,
    // Browsers report GPX inconsistently (often as ""), so the client always sends this type.
    types: { "application/gpx+xml": "gpx" },
  },
};

export const MAX_PHOTOS_PER_POST = 6;
export const MAX_POST_TEXT = 2000;

/** What POST /api/uploads returns: how the browser should send the file. */
export type UploadTicket =
  | { driver: "vercel-blob"; pathname: string; token: string; contentType: string }
  | { driver: "local"; pathname: string; uploadUrl: string; url: string; contentType: string };

export const mb = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

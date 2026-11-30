/**
 * Public runtime configuration.
 *
 * Only non-secret values belong here. The Gemini key and every other
 * credential stay in the FastAPI backend's own .env file.
 */
/** Public address of this web app, used inside printed QR codes. Falls back to the current origin. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || null;

/**
 * Where "Contact" in the footer points (an email as mailto:, a form or a repository's issues).
 * Optional: without it the footer shows no contact link rather than an invented address.
 */
export const CONTACT_URL = process.env.NEXT_PUBLIC_CONTACT_URL?.trim() || null;

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_MENUMIND_API_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

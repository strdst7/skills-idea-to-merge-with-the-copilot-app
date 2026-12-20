// Pure bookmark helpers — no DOM, no browser APIs.
//
// Kept free of `window` / `localStorage` so they can be imported by unit tests
// under Node and by the component's client-side <script> in the browser.

export const STORAGE_KEY = 'mona-bookmarks';
export const COUNTER_KEY = 'mona-bookmarks-counter';
export const SLUG_PREFIX = 'mona-';
export const SEPARATOR = ' :: ';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const SLUG_PATTERN = /^mona-[0-9A-Za-z]+$/;
const SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;

/**
 * Normalise a user-typed URL. Accepts input with or without a scheme and
 * returns the canonical absolute URL (or '' when the input is not usable).
 * Pure and total: never throws.
 */
export function normaliseUrl(input) {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return '';
  const candidate = SCHEME_PATTERN.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return '';
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
  if (!parsed.hostname) return '';
  return parsed.href;
}

/** Encode a non-negative integer as base62 (0-9, A-Z, a-z). */
export function encodeBase62(value) {
  let n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 0) n = 0;
  if (n === 0) return ALPHABET[0];
  let out = '';
  while (n > 0) {
    out = ALPHABET[n % ALPHABET.length] + out;
    n = Math.floor(n / ALPHABET.length);
  }
  return out;
}

/** Build the short slug for a counter value: `mona-` + base62. */
export function nextSlug(counter) {
  return `${SLUG_PREFIX}${encodeBase62(counter)}`;
}

/** The exact visible format used in the UI and in tests. */
export function formatBookmark(bookmark) {
  if (!bookmark || typeof bookmark !== 'object') return '';
  const url = typeof bookmark.url === 'string' ? bookmark.url : '';
  const slug = typeof bookmark.slug === 'string' ? bookmark.slug : '';
  return `${url}${SEPARATOR}${slug}`;
}

/** Keep only well-formed {url, slug} entries, de-duplicated by slug. */
export function sanitiseBookmarks(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const url = typeof entry.url === 'string' ? entry.url.trim() : '';
    const slug = typeof entry.slug === 'string' ? entry.slug.trim() : '';
    if (!url || !slug) continue;
    if (!SLUG_PATTERN.test(slug)) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push({ url, slug });
  }
  return out;
}

/**
 * Parse whatever is in localStorage into a clean bookmark list.
 * Handles empty, corrupted, legacy ({url: slug} map, or {bookmarks: [...]})
 * and non-array values by recovering instead of throwing.
 */
export function parseBookmarks(raw) {
  if (raw == null) return [];
  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return [];
  }
  if (Array.isArray(parsed)) return sanitiseBookmarks(parsed);
  if (parsed && typeof parsed === 'object') {
    // Legacy wrapper shape.
    if (Array.isArray(parsed.bookmarks)) return sanitiseBookmarks(parsed.bookmarks);
    // Legacy map shape: { "https://example.com": "mona-7fk2" }.
    const entries = Object.entries(parsed).map(([url, slug]) => ({ url, slug }));
    return sanitiseBookmarks(entries);
  }
  return [];
}

/** Read a counter from an untrusted stored value, falling back to `fallback`. */
export function parseCounter(raw, fallback = 0) {
  const n = Number.parseInt(typeof raw === 'string' ? raw : String(raw ?? ''), 10);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

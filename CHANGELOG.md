# Changelog

## v0.1.0 — Bookmarks feature

First working release of **Mona's Bookmark Manager App**.

### Added

- Add a bookmark by its **original URL**, typed with or without `https://`; input is normalised before saving (`example.com` → `https://example.com/`).
- Locally generated base62 **short slugs** with a `mona-` prefix (e.g. `mona-132G`) — no shortener service or backend.
- Saved list rendering each bookmark as `https://… :: mona-…`, with a **Copy** button per slug and a **Clear all** action.
- Browser persistence under the `mona-bookmarks` key in `localStorage`, re-rendered on page load so bookmarks survive a reload and stay in sync across tabs.
- Defensive storage layer that validates stored data as `{url, slug}[]`, drops malformed entries and recovers from corrupted, legacy or non-array values without throwing.
- Unit tests (`npm test`, Node's test runner) for URL normalisation, storage recovery and the exact `" :: "` formatting.
- Base-layout styling polish using the bundled Monaspace fonts.

### Fixed

- Base layout styles now apply globally, so the bookmarks form, list rows, slug badge and Copy button render as designed.

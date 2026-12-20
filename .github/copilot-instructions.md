# Copilot instructions

Project context Copilot should apply to every session in this repository.

## Stack

- Framework: Astro (static output).
- Language: TypeScript.
- Styling: plain CSS in the base layout.

## Conventions

- Keep components small and focused.
- Prefer semantic HTML and accessible markup.
- Do not close, or add closing keywords for, the exercise walkthrough issue (issue #1) in any pull request. The exercise's GitHub Actions workflows manage that issue. When you open a pull request for app work, link only the specific app work-item issue you are implementing.

## Persistence and hydration rules

- **Persistence:** bookmarks are saved in the browser only, serialised as JSON under the `mona-bookmarks` key in `localStorage`. There is no backend and no shortener service. Treat stored data as untrusted: validate that the parsed value is an array of `{ url, slug }` objects, drop malformed entries, and recover from empty, corrupted, legacy or non-array values without throwing. When clearing bookmarks, remove the same `mona-bookmarks` key.
- **Hydration:** all browser-only code — `localStorage`, DOM wiring, slug generation — runs only behind a client-side boundary: inside the component's inline `<script>` (or an island hydrated with the `client:load` directive). Never touch `localStorage`, `window` or `document` in Astro frontmatter or during the static build/SSR pass, so `npm run build` stays green. The submit handler must call `event.preventDefault()` as its first statement so a runtime error can never fall back to a native form submit that reloads the page.

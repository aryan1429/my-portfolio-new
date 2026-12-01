# Portfolio engineering standard

The shared bar for every project linked from this portfolio (the portfolio itself, Mr Sarcastic, TextMoodDJ,
Expense Tracker, Chest X-ray Report Generator, Gym Tracker, and whatever ships next). A recruiter should be able to
open any of them cold and find the same things: a fast, legible, accessible UI; an honest status; a backend that
says whether it is healthy; and a git history that reads like a team's.

Each section ends with a **Done when** line: a check you can run, not an aspiration. Part 7 collects those lines
into a per-repo checklist, and Part 8 is the git playbook.

---

## 1. Design tokens

Every colour, font, radius, easing and duration is a named token. Components never hard-code a hex value or a
cubic-bezier. In Tailwind v4 the tokens live in one `@theme` block (here: `src/app/globals.css`). In other stacks
they go in CSS custom properties on `:root`, or a `tokens.ts` file that feeds the same names into CSS.

| Group | Tokens (this repo) | Rule |
|---|---|---|
| Surfaces | `ink` `#07070a` (page), `ink-2` `#0e0e13` (raised) | Dark-first. Each raised layer is one step lighter, never more than two levels deep. |
| Text | `paper` `#f4f4f6`, `mute` `#8b8b98` | Body copy is `paper` or `paper/70+`. `mute` is for metadata only. |
| Lines | `line` = `rgb(255 255 255 / 0.08)` | 1px hairline borders and dividers. No drop shadows to separate surfaces. |
| Brand | `tech` `#5b6cff`, `tech-2` `#22d3ee`, `edit` `#ff2e4d`, `edit-2` `#ffb020`, `accent` (route-driven) | Accents mark action and identity. They do not carry state. |
| **State** | `status-ok` `#34d399`, `status-warn` `#fbbf24`, `status-down` `#ff5a6e`, `status-idle` `#5d5d6a` | Health, validation and alerts only. ok / warn / down pass AA as text on `ink` and `ink-2`. `idle` is for dots, never text. |
| Type | `font-display` (Syne), `font-sans` (Inter), `font-mono` (JetBrains Mono) | Display for headings, sans for body, mono for metadata. Metrics always use `font-mono tabular-nums`. |
| Motion | `ease-expo` `(0.22,1,0.36,1)`, `ease-cut` `(0.76,0,0.24,1)` (+ `ease` / `gsapEase` in `src/lib/motion.ts`) | Two curves for the whole product: one to enter, one to cut. |

**State is driven by data, not by the component.** Map a domain state to a token through one lookup table, such as
`HEALTH_TONE` in `src/components/status/tone.ts`. Do not scatter `text-emerald-300` across components. A new state
means one new row in the table.

**Done when:** a search for `#[0-9a-f]{6}` in components finds only the token file and SVG / brand marks. Each state
appears in exactly one tone map.

## 2. Motion

- **Purpose.** Motion explains a change: an entrance, a state change, a cut between routes. Nothing loops forever
  except a live indicator, such as the "operational" ping.
- **Primitives.** Use the shared primitives (`@/components/motion`: `Reveal`, `KineticText`, `TiltCard`, and so on)
  before writing a new animation. They already wait for the preloader and page wipe, and they already handle
  reduced motion.
- **Cheap properties.** Animate only `transform`, `opacity` and `filter`, plus `width` on decorative meters. Do
  per-frame work through refs or the GSAP ticker, never React state.
- **Reduced motion.** `prefers-reduced-motion: reduce` shows the final state at once. In Tailwind, use
  `motion-safe:animate-*` and `motion-reduce:transition-none`. In JS, use `usePrefersReducedMotion()`. Show
  information without motion: a pulsing dot always has a text label beside it.
- **Timing.** 150-300 ms for UI feedback, 500-900 ms for entrances. Stagger at most 6 items, then cap the delay.

**Done when:** the page reads correctly with the OS "reduce motion" setting on, and no layout shift (CLS) comes
from an animation.

## 3. Accessibility (WCAG 2.2 AA)

- **Contrast.** Text is ≥ 4.5:1 (≥ 3:1 for text 24px and up, or 18.66px bold and up). Check every translucent
  text colour, such as `paper/55` on `ink`, against its real background.
- **Targets.** Interactive elements are at least 44×44 px (`min-h-11 min-w-11`). For a visually small control, use
  padding or a negative margin, not a smaller hit area.
- **Focus.** `:focus-visible` gets a 2px outline in the accent colour. Never write `outline: none` without a
  replacement.
- **Semantics.** Use real `<button>` and `<a>` elements. Each region has one heading. Status text that changes goes
  in a `role="status"` (polite) region. A ticking counter, such as "checked 12s ago", stays out of the live region.
- **Text alternatives.** Decorative dots, bars and glyphs are `aria-hidden`. Their meaning is repeated in an
  `sr-only` span or a visible label.
- **Keyboard.** Every flow works with the keyboard alone. A dialog traps focus and returns it to its opener.

**Done when:** keyboard-only and screen-reader passes find nothing new, and an axe / Lighthouse a11y run reports no
violations.

## 4. Responsiveness

- Design at **375 px** first, then check 768, 1024, 1440 and 2560 (ultrawide content is capped by `container-x`,
  max 1440px).
- **No horizontal overflow** at any width. Measure it (`document.documentElement.scrollWidth - innerWidth <= 0`)
  rather than trusting a screenshot.
- Long strings (hostnames, emails, repo paths) get `min-w-0` + `truncate` or `break-words`. Titles wrap and are
  never cut off.
- Grids collapse as 1 → 2 → 3 columns. Tables become stacked rows below `md`, with the same DOM order as the
  desktop layout.

**Done when:** an automated sweep at 375 / 768 / 1440 / 2560 reports overflow ≤ 0 and no console errors.

## 5. Backend patterns

### 5.1 Health endpoints

Every deployed backend exposes `GET /health` (or `/api/health`) and returns this in under 100 ms without touching
slow dependencies:

```json
{ "status": "ok", "version": "<git sha>", "uptimeS": 1234, "checks": { "db": "ok" } }
```

- 200 means healthy. 503 means a required dependency is down, with the dependency named in `checks`.
- No secrets, hostnames, stack traces or user data in the body.
- The portfolio's `/api/status` probe (`src/lib/status/`) reads these URLs (`warmUrl`). If the probe gets any
  response below 500, the backend counts as awake. A timeout means it is cold-starting.

### 5.2 Status aggregation (this repo)

- The URLs to check are fixed in source (`PROBE_TARGETS`). Never take a URL from the request, because that turns
  the endpoint into an SSRF proxy.
- The probe sends HEAD first and falls back to GET only on 405 / 501. It never reads the response body. It has a
  6 s budget per target, runs targets in parallel, and never rejects.
- The page never waits for the probe. The UI fetches it on the client after hydration, through one shared store,
  and refreshes every 60 s while the tab is visible.
- If the probe fails, the UI says so ("Live check unavailable · Project cards show declared status.") and keeps the
  last good result. It never shows a fake "operational".
- Measured state comes only from the probe. Declared caveats are data flags (`declaredPartial`), shown as their own
  muted badge; never derive a state from page copy. Only services are probed: downloads (APKs on GitHub Releases)
  are listed as artifacts, because timing github.com measures GitHub, not the project.
- When a project has a backend, show its latency next to the frontend one ("UI 80 ms · API 1.24 s"): a CDN-hosted
  frontend always reads ~80 ms, so the API number is the one that says something.

### 5.3 Caching

| Layer | How | Example |
|---|---|---|
| Server (Next 16, `cacheComponents`) | `"use cache"` + `cacheLife({...})` in a helper. Segment config (`export const revalidate/dynamic`) is not allowed. | `cachedProbe()` in `src/app/api/status/route.ts` |
| Request-time | `await connection()` before reading the clock or the network | `/api/status` |
| CDN | `CDN-Cache-Control: public, max-age=60, stale-while-revalidate=300` for shared caches, plus `Cache-Control: public, max-age=0, must-revalidate` for browsers. Do not put `stale-while-revalidate` in `Cache-Control`: Chrome applies it too, so it serves old data and sends a second background request on every load. | `/api/status` |
| Client | One shared store per resource. Reuse results younger than 10 s when components remount. | `src/lib/status/store.ts` |

A `cacheLife` with `expire` under 5 minutes is left out of the build-time prerender. Use that for live data.

### 5.4 Rate limiting

- Any endpoint that does work per request (LLM calls, email, writes) is rate-limited **per IP and per route**. Use
  a sliding window in Redis or Upstash in production. An in-memory limiter is only for development and a single
  instance.
- Return `429` with `Retry-After`, and a JSON body `{ "error": "rate_limited", "retryAfterS": n }`.
- Endpoints without input, like `/api/status`, are bounded by caching instead: at most one origin run per instance
  per minute.

### 5.5 Guest mode

Each project with auth offers **"Try as guest"**, so a recruiter can reach the core flow in one click:

- A seeded, read-mostly demo account, or an ephemeral session namespace that is reset nightly or on a TTL.
- Guests cannot send email, upload large files or call paid APIs without a tight quota (see 5.4).
- The UI marks guest mode clearly and offers "Sign up to keep your data".

### 5.6 Export and share

- Data a user creates (reports, logs, conversations) can be exported as **JSON + one human format** (CSV / PDF /
  Markdown).
- A share link is an unguessable ID (≥ 128-bit random) that the owner can revoke and can make expire. It is never
  a sequential primary key.
- Shared pages are read-only, `noindex` by default, and strip any personal data.

### 5.7 Secrets handling

- Secrets live in the host's env store (Vercel, Render, AWS SSM). `.env*` files are git-ignored. Each repo commits
  a `.env.example` with names only and no values.
- Anything prefixed `NEXT_PUBLIC_` or `VITE_` ships to the browser, so it must never hold a secret.
- Never log request bodies, tokens or headers. Redact before logging.
- A leaked key is rotated first, then scrubbed from history. Rotating is the actual fix.
- Run `gitleaks detect` (or `git log -p | grep -iE "api[_-]?key|secret|token"`) before making a repo public.

**Done when:** health returns 200 in < 100 ms, abuse-prone routes return 429 under load, guest mode reaches the
core flow in one click, and `gitleaks` is clean.

## 6. Performance budget

- LCP < 2.5 s and CLS < 0.05 on a mid-range phone over 4G. Pages must not wait on any API call.
- Use `next/image` with correct `sizes`. Lazy-load heavy 3D or video code behind interaction or idle time.
- Client data fetching starts on idle (`requestIdleCallback`) and pauses while the tab is hidden.

---

## 7. Per-repo checklist

Copy this into each repo's README or PR template and tick it before calling the project "portfolio-ready".

```markdown
### Portfolio-ready checklist
**Design & UX**
- [ ] Colours / fonts / easings come from tokens; state colours from one tone map
- [ ] Dark-first, hairline borders, display + mono type, metrics in `tabular-nums`
- [ ] 375 / 768 / 1440 / 2560: no horizontal overflow, no clipped titles
- [ ] Reduced motion: final states shown, no information lost
**Accessibility**
- [ ] Text contrast ≥ 4.5:1 (AA), targets ≥ 44 px, visible focus ring
- [ ] Keyboard-only pass; dialogs trap and restore focus; live regions only for state changes
**Backend**
- [ ] `GET /health` → 200 JSON in < 100 ms, no secrets in the body
- [ ] Rate limit on every route that costs money or sends mail (429 + Retry-After)
- [ ] Caching headers set deliberately (`CDN-Cache-Control` for the CDN, `Cache-Control` for browsers, or `no-store`), nothing cached per user by accident
- [ ] Guest / demo mode reaches the core flow in one click
- [ ] Export (JSON + CSV/PDF) and revocable share links where users create data
**Security**
- [ ] `.env*` ignored, `.env.example` committed, no secrets in `NEXT_PUBLIC_*` / `VITE_*`
- [ ] `gitleaks detect` clean; CORS limited to the real frontend origin
**Delivery**
- [ ] README: what it is, live link, stack, screenshots, how to run, env table, known limits
- [ ] `tsc --noEmit`, lint and build pass; preview deploy checked before merge
- [ ] Live URL + health URL registered in the portfolio (`liveUrl`, `warmUrl`, honest `liveNote`)
```

## 8. Git playbook: branches, commits, pushes

### Branches

- `main` is always deployable, and production deploys from it.
- One branch per change: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`, `refactor/<topic>`,
  `perf/<topic>`. Example: `feat/live-status`.
- Keep branches short-lived (days, not weeks). Rebase on `main` before opening the PR.

### Commits (Conventional Commits)

```
<type>(<scope>): <imperative summary, ≤ 72 chars>

<why, not what — wrap at 100>

BREAKING CHANGE: <only when it is one>
```

- Types: `feat`, `fix`, `perf`, `refactor`, `style`, `docs`, `test`, `build`, `ci`, `chore`.
- Example: `feat(status): add /api/status probe and live system status panel`.
- Each commit builds on its own. Do not mix formatting churn with logic changes.
- Never commit `.env*`, build output (`.next/`, `out/`) or credentials. Check `git diff --staged` before every
  commit.

### Push → preview → merge

1. `npx tsc --noEmit -p . && npm run lint && npm run build`, all green locally.
2. `git push -u origin <branch>`, which creates a **preview deploy** (Vercel) for the branch.
3. Open a PR: what and why, screenshots at 375 and 1440, how it was verified, and risks.
4. On the preview URL, smoke-test the changed routes and new endpoints (for example
   `curl -I <preview>/api/status` shows the `CDN-Cache-Control` header and a cache hit on the second call), check the console, and do the 375px overflow
   check.
5. Squash-merge into `main` with a Conventional title. Delete the branch.
6. After the production deploy, re-check the live URL. If anything regressed, revert first and fix after.

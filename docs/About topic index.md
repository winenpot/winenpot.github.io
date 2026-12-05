---
project: winenpot.github.io
type: design-note
status: complete
---

# About: topics instead of grades

The owner asked to remove the course-and-grade card and replace it with a clickable, non-word-cloud index of the topics they return to. The interests already curated in `src/content/profile/interests.yaml` are the source of the topic labels; the essay `tags` field is the source of actual matches. No new independent list of topics belongs in code.

## Design

First attempt: two ruled columns with nodes. The owner rejected it as too tidy and office-like. Replace that approach, not the underlying content links.

Revised direction: one left-anchored card about 20% wider than the story card above it on desktop. Remove the portrait's two-row span so the card can actually begin at the left of the next row without leaving a blank grid row. Inside, show every topic as a loose, ragged composition of large words and smaller hashtag-like tags, without bullets, ruled lines, or a fixed pattern. Keep a normal wrapping flow beneath the scatter so links never overlap and keyboard order matches visual order. A prominent, accessible 24-sided die sits in the card's upper-right corner. Rolling it chooses a uniformly random face from 1–24; each face picks one of 24 randomly generated arrangements for this visit. Arrange all topics in every outcome, randomly varying order, offset, size, and text treatment. A repeat face is allowed like a real die. Roll motion is transform-only and skipped for reduced motion. Without JavaScript, the links remain visible in an ordinary loose wrap and the inert die stays hidden. Don't add p5 or an external icon dependency just to draw the die.

Visual refinement: take the dimensional-face idea from [dice-box](https://github.com/3d-dice/dice-box) without installing its physics/WebGL runtime. Project a 24-triangle tetrakis hexahedron as a shaded SVG in the existing palette; rotate only the die body, not the button or card. The number remains on the die, but there is no caption below it. Size the topic field for the tallest of its 24 arrangements once fonts are ready, before revealing the button, and recalculate when its width changes. A roll can rearrange text without resizing the card.

At 375 px: the topic card still sits in normal document order after the story, fills the available width, and uses small bounded offsets so it cannot spill off screen. At 640 px and 1024 px, widen the card on the left while leaving space to the right, rather than centering it. The same content data and `/writing/?tag=` links remain; future writing still joins automatically.

## Truthfulness and behavior

There is currently only one sample essay, tagged `meta` and `sample`; none of the eight curated interests has an essay yet. A topic remains clickable, but Writing shows `No essays tagged #topic yet` and a clear way back to all writing rather than silently resetting the filter to All or pretending the sample is relevant. As real essays are added, the same links and filter discover them automatically. Matching ignores letter case; the authored label in the interests file is preserved visually. No placeholder essays or invented writing.

The owner dislikes grades, including the identical course list on the résumé. Remove that entire list from the profile data, CMS form and schema, and remove both renderings. Keep the degree and school on the résumé. The About story needn't narrate a transcript either; keep its main thought about finding structure. Update the content how-to so future additions don't require touching code.

## Acceptance

- At 375, 768, 1024 and 1440 px, no horizontal overflow or overlapping links; each topic link >= 44 px high, focus visible; no visible grades on About or résumé.
- Click a topic and confirm the URL, selected hashtag, and a truthful zero-state. All clears it. Add a temporary local essay tagged `geometry` as a verification fixture, confirm it appears via the same link, then remove the fixture; do not invent published content.
- Verify both pages with and without JavaScript (the existing client-side filter degrades to the full writing index without JS), and with reduced motion.
- Run `pnpm run check`, `pnpm run check:cms`, `pnpm build`, take before/after screenshots on the dev server; publish only after owner approval. Approval to deploy was given after the faceted-die preview.

## Local verification

- Isolated worktree at `C:/Users/crusa/Code/winenpot-about-topics`, based on deployed `03e6679`. The original `main` checkout and its unrelated uncommitted edits are left alone. Private diary recovery on `D:` is not part of this site change.
- Astro check 0 errors/warnings; CMS schema check passed; build generated 19 routes. Existing Astro deprecation and bundle-size warnings remain.
- Browser at 375, 768, 1024 and 1440 px: no grades on About or résumé, all topic links >= 44 px, no horizontal overflow. The desktop card is 983.95 px wide versus the 820.67 px story card above (1.199×) and begins at the same left edge as the portrait. The layout has no bullets or ruling.
- Rolled through 96 outcomes at each viewport. On 375 and 1440 px all 24 faces and all 24 arrangements appeared; every layout kept eight distinct links, with no overlapping or out-of-card tap targets. A real mobile tap changed the face after moving the die below the sticky navigation; the first attempt was intercepted by the existing sticky nav when the card was scrolled underneath it. Keyboard Enter (sent with CR text in CDP) and Space activate the die. Focus remains visible, and reduced motion skips its transform animation. Without JS the die is hidden and all eight ordinary links remain.
- Clicking `#geometry` opens `/writing/?tag=geometry` with the sample hidden and `No essays tagged #geometry yet`; All restores the list. `?tag=meta` still finds the sample. Work and Lab filters still work.
- Added a temporary local essay with `Geometry` tag; the About link found it automatically despite letter case. Removed the test essay immediately afterward. Without JavaScript, the links remain ordinary navigation to Writing, but the client-side filter cannot apply; the unfiltered list is shown (existing TagFilter limitation).
- Before/after screenshots: [desktop before](evidence/about-topics/before-desktop.webp), [first desktop iteration](evidence/about-topics/after-desktop.webp), [final faceted desktop](evidence/about-topics/faceted-desktop.webp); [375 px before](evidence/about-topics/before-phone.webp), [first phone iteration](evidence/about-topics/after-phone.webp), [final faceted phone](evidence/about-topics/faceted-phone.webp). The sticky navigation can cover content on narrow phones; that is a pre-existing global issue, not changed in this pass.
- Production-preview About performance versus the live page (one 2.5 s sample each, 1440 px): idle p95 6.3 ms both, scroll p95 6.3 ms both. After eliminating a redundant second sizing pass, three preview navigations recorded no startup long tasks. The die has no continuous animation or scroll/pointer listeners; one run is not proof of a performance improvement.
- Faceted-die regression: 24 faces/14 vertices/36 edges, 120 rolls at each of 375/768/1440 px without changing the card height, plus a real CDP touch tap, reduced-motion and no-JS checks. A startup regression test caught the redundant second 24-layout sizing pass; the field now waits for fonts and sizes once before the die becomes available. Final pre-deployment gates: `pnpm run check` (0 diagnostics), `pnpm run check:cms` (12 collections), `pnpm build` (19 pages), and 12 focused browser/geometry/timeline tests passed. Astro Markdown deprecation and Vite chunk warnings predate this change.

# D&J Scaffolding landing page

Static site: `index.html`, `blog.html`, `css/styles.css`, `js/main.js`, `js/hero.js`. No build step.

## Hero under review (2026-11-07)

`index.html` carries three hero concepts (Erection Sequence, The Climb, Steel &
Signal); a floating switcher cycles them (`?hero=erect|climb|signal`, also
remembered in localStorage). `js/hero.js` runs them. Once the client picks one,
delete the other two sections and their blocks in `css/styles.css` and
`js/hero.js`. Big Shoulders Display is loaded only for Steel & Signal; drop it
from the fonts link if that concept goes.

## Mobile hero layout: D · Side rail chosen (2026-11-11)

Below 64em (1024px) each concept's sketch (`.hero__sketch`) sits in one of four
layouts, set by `data-layout` on `.heroes`: `stack` (A, text then sketch),
`scrim` (B, sketch behind a dark panel), `viewfinder` (C, cropped window above
the text) and `rail` (D, narrow strip on the right). In every layout the sketch
stays visible and takes touch (drag across it; tap Erection Sequence to
rebuild). Desktop is unchanged.

**D · Side rail is the chosen layout.** The client picked it on 2026-11-11, but
asked for the other three to be kept, so nothing has been deleted: all four
still have their CSS block, their `LAYOUTS` entry and their entries in both
`VIEWS` tables. Two constants at the top of `js/hero.js` decide what is live:

- `LAYOUT = 'rail'` — the active layout. Change this one word to try another.
- `LAYOUT_REVIEW = false` — `true` brings back the review controls: the
  "Mobile layout" button in the `.review-dock`, `?layout=` and the remembered
  choice in localStorage (`dj-hero-layout`).

While `LAYOUT_REVIEW` is false, `?layout=` and any stored value are ignored and
the layout button stays hidden, so the page always opens in `LAYOUT`.
`data-layout` in `index.html` is set to match; `js/hero.js` rewrites it on load.

Once the client is done with the other three, in the "Hero: below 64em" block of
`css/styles.css` keep the shared rules and the `rail` block, delete the other
three, and fold its `[data-layout]` selectors into plain ones; in `js/hero.js`
keep only its entries in the two `VIEWS` tables and remove `LAYOUTS`, `LAYOUT`
and `LAYOUT_REVIEW`. When the hero concept is chosen too, delete the
`.review-dock` (markup, CSS, and the switcher block in `js/hero.js`).

## Motion on touch screens (2026-11-11)

Mobile runs the same scroll-triggered and autoplay motion as desktop. Only
hover motion is dropped, because a touch screen latches `:hover` on whatever
was last tapped and never clears it. Two rules of thumb:

- A rule that **pauses** an animation on `:hover` must sit inside
  `@media (hover: hover)`, with the `.is-paused` (button) half left outside it.
  Getting this wrong froze the "Who We Are" mosaic and the Steel & Signal
  hazard tape for the rest of the visit after a single tap.
- Hover **movement** is switched off wholesale in the `@media (hover: none)`
  block at the end of `css/styles.css`, which zeroes `--lift-button`,
  `--lift-card`, `--zoom-card` and `--icon-nudge` the same way the
  `prefers-reduced-motion` block does. Colour feedback and the `--tap-scale`
  press feedback stay. New hover motion should go through those tokens; the
  one exception already listed there is `.kit-card__media svg`.

The scroll-driven "What We Do" scene only pins while every service fits its
pinned cell (`fits()` in `js/main.js`). The short-phone block in `css/styles.css`
(`max-width: 63.99em` with `max-height: 52em` / `41em`) tightens the copy and
the yard's share so it pins on phones too. Below about 600px of viewport height
it still falls back to the plain, fully drawn scaffold. "Our Work" (the 3D card
stack) stays desktop-only — below 64em it is a swipeable row of job cards.

Below 48em the panels run edge to edge: `--edge` (the side inset of the hero,
Who We Are, What We Do, Products and Our Work panels) is `0px` there, and
those same panels lose their rounded corners (end of the "< 48em" block in
`css/styles.css`). Boxes that still sit inside the gutter keep their corners.
A new full-width panel needs adding to that `border-radius: 0` list.

## Reduced motion means gentle motion, not none (2026-11-11)

The client's own test phone (Android 10, Chrome) reports
`prefers-reduced-motion: reduce`, and many Android phones switch it on with
Battery Saver. When the site stopped *all* motion for it, the client saw a
dead page and reported "animations don't work on mobile". The client then
chose this policy for visitors with the setting on:

- **Plays:** the hero intros (headline rise, the Erection Sequence drawing and
  its lift count, the Steel & Signal word sweep), scroll reveals as plain fades
  (`--reveal-distance: 0px`, `--settle-scale: 1`), the stat counters, the
  section-title rules and process line, and What We Do building as you scroll
  (`pinScene({ gentle: true })`, with the title and drawing held still).
- **Stops:** everything continuous or parallax: the Who We Are mosaic, the
  hazard-tape ticker, the spinning lattice, The Climb, the hero depth layers,
  photo and strip parallax, the Our Work card stack, plus hover movement and
  the cursor effects.

A new animation belongs in the first list only if it runs once and stays in
place; anything that loops, follows the pointer or moves layers at different
speeds goes inside `prefers-reduced-motion: no-preference` (CSS) or behind
`reduceMotion` (JS). The reduce block uses `transition: none`, not a near-zero
duration: elements with no transition of their own default to
`transition-property: all`, so a 0.01ms duration made every property lag one
frame and broke `fits()`.

To see the full-motion version on that phone, turn off Accessibility → Remove
animations (and Battery Saver).

## Blog: the site-log index (2026-11-11)

`#blog` in `index.html` is an editorial list, one row per article. The rows are
written in the HTML, not rendered by JavaScript, so the list reads and links
with JS off; `js/main.js` (the `.log` block) adds the rest. Two interaction
models, chosen by media query, never both at once:

- `(hover: hover) and (pointer: fine)`: the row's title link is stretched over
  the whole row, and one shared `.log-preview` follows the cursor (rAF + lerp,
  `transform` only). Keyboard focus parks that same preview beside the row.
- `(hover: none)`: the title link is swapped for a disclosure button
  (`aria-expanded`/`aria-controls`) and the row expands in place, one at a
  time; the panel holds the link to the article.

The category filters are built from the rows, so they can't disagree with
them: add a row and its filter and counts follow. The active filter is in the
URL as `?category=` (`replaceState`), and is announced through
`.log__status`. Filtering applies at once and fades the remaining rows in
locally, rather than cross-fading the whole page as `#products` does.

To add an article, copy one `<li class="log-row">` and set `data-cat`,
`data-img`, a unique panel `id`, and the row's own text. Read times are the
article's word count at 200 words a minute, rounded up.

`.post__meta` / `.post__tag` are still used by `blog.html`; the rest of the old
`.post` card CSS went with the card grid this replaced.

Duplicated from the FirstFix landing page (`StudioProjects\firstfix-landing`) on
2026-11-07 and re-skinned for D.J. Scaffolding Limited, Bristol (company no.
04427074). This is not D&J Scaffolding S.E. Ltd (Kent, no. 17566764), an
unrelated company.

## Pitch preview on Vercel (2026-11-11)

The site is hosted on Vercel as an unsolicited pitch to D&J, using their
photos, logo and copy without their go-ahead. Until they agree to it, it stays
out of search engines and must not take real enquiries:

- `<meta name="robots" content="noindex, nofollow">` in `index.html` and
  `blog.html`, and an `X-Robots-Tag` header on every path in `vercel.json`
  (that also covers the images).
- The quote form says it's a preview and points to D&J's phone and email,
  and doesn't clear what was typed (`js/main.js`, the form submit handler).

At launch, remove all three and wire the form to a real inbox or form service.
Leaving the noindex in would keep the live site out of Google.

## Vercel Web Analytics (2026-11-23)

Enabled in the Vercel dashboard. Each page loads it with two tags at the end
of `<head>` (the `window.va` queue and `/_vercel/insights/script.js`), which is
what `@vercel/analytics`'s `inject()` does. There's no build step, so the npm
package can't be imported in the browser: a new HTML page needs the same two
tags copied in. The script only exists on Vercel deployments, so locally it
404s and nothing is counted. Noindex doesn't affect it.

## Content sources

- Copy, contacts, customers and accreditations come from the client's current
  site, djscaffold.co.uk. The full extract is in
  `StudioProjects\djscaffold-co-uk-extract.md`.
- Company number, registered office and incorporation date come from Companies House.
- All photos in `assets/images/dj/` are the client's own, from their site's
  gallery. Most carry their "djscaffold.co.uk" watermark. The logo mark is
  cropped from their `Logo.jpg`. Permission to reuse them hasn't been confirmed.
- The temporary-roof and hoarded-walkway services, job captions and locations
  are inferred from gallery album names and photos, not stated by the client.
- Accreditations (CHAS, SafeContractor, Scaffolding Association, CISRS, CITB,
  CSCS) are shown only as logos on their site. They haven't been verified.
- Products (`#products`): only Tube & Fittings comes from their site (the
  coupler spec pages and the "Traditional systems" / "Scaffold tubes"
  sidebar). The other 25 items fill out a typical scaffolder's range and need
  D&J to confirm what they supply, hire or only erect. The product drawings
  are SVG placeholders for real photos.
- Brand colours are the logo's black, white and yellow (#f1ce01). Their site
  banners and lorries use red and white instead.
- Blog (`#blog`, `blog.html`): the four articles are researched from HSE,
  legislation.gov.uk and Bristol City Council, each citing its sources. The
  publication dates shown in the index (all 7 Nov 2026, the date they went up
  with the site) are not from D&J and need confirming.

## Tool calls

Keep tool responses small: request the narrowest scope that answers the
question, and narrow further before retrying a call that came back truncated.

### `mcp__claude_ai_Figma__get_design_context`

The largest context consumer in this project's history. Before calling it:

- Scope to the smallest node covering what you are implementing. Call
  `get_metadata` first to get the child node id and pass that — never a whole
  page or top-level frame. Requesting the full page frame here returned a
  response that exceeded the 25,000-token tool limit and was truncated.
- Leave `forceCode` unset. It overrides the server's own size guard and forces
  a full code dump on nodes that would otherwise return metadata only.
- Pass `excludeScreenshot: true` on repeat calls for a node whose render you
  have already seen.

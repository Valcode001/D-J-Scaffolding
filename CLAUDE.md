# Northbrace Scaffolding — demo landing page

Static site: `index.html`, `blog.html`, `css/styles.css`, `js/main.js`, `js/hero.js`. No build step.

An unbranded demo for showing to scaffolding prospects. **Northbrace Scaffolding
is a made-up brand.** Every name, address, number and figure on the page is a
placeholder (listed below). Nothing here belongs to a real business.

## Demo brand and placeholders (2026-11-18)

- **Brand:** Northbrace Scaffolding (header shows "Northbrace"; legal line
  "Northbrace Scaffolding Ltd"). Checked by web search on 2026-11-18: no
  construction, scaffolding or equipment firm found trading under the name.
  Not a trademark or Companies House check.
- **Logo:** `assets/images/brand/northbrace-mark.png` (320px), a Playfair
  Display Bold "N" on black, stems white, diagonal in the brand yellow
  `#f1ce01` (the brace). Favicon and Apple touch icon are the same mark at
  64px and 180px. Drawn from the font, no icon from any real brand.
- **Location:** Leeds, covering Yorkshire and the North. Town names in the
  copy (Leeds, Bradford, Wakefield, York, Harrogate, Hull) are real places;
  the jobs are fictional.
- **Phones** use Ofcom's ranges reserved for drama, so they can never reach a
  real line: 0113 496 0000, 0113 496 0710, 07700 900123, 07700 900456, and
  07700 900000 as the form placeholder.
- **Emails:** hello@ / quotes@northbracescaffolding.com. The domain was
  unregistered on 2026-11-18 (the short northbrace.com is someone else's).
- **Address:** Unit 4, Ledger Way, Leeds LS0 0NB. There is no LS0 district
  and no Ledger Way in Leeds.
- **Company no.** 00000000, **VAT** GB 000 0000 00.
- **Figures:** founded 2010, "15+ years", limited company since 2012.
- **Accreditations** are generic wording ("Accredited safety scheme", "Trade
  body member", "Carded scaffolders"), not named schemes. Customers are client
  types, not company names. Reviews are still a visible placeholder.
- The quote form sends nothing and says it's a demo (`js/main.js`, the form
  submit handler). `noindex` stays in both pages and in `vercel.json`.

To turn this into a real client's site: swap the brand, the mark and icons,
every contact detail above, the figures and the job captions, then name their
real accreditations and wire the form to an inbox.

## Images

All photos are from Pexels (free for commercial use, no attribution needed),
cropped to the slots' original sizes: hero 2880x1234, 1600x686 and 1200x1500
(mobile), everything else 640x640. Sources, with the Pexels photo IDs, are in
`IMAGE-CREDITS.md`. Every image was checked at full size for logos, readable
signage and identifiable faces; several were cropped to keep a scaffolding
firm's banner or a number plate out of frame. Don't recrop them wider without
checking again.

## Hero under review

`index.html` carries three hero concepts (Erection Sequence, The Climb, Steel &
Signal); a floating switcher cycles them (`?hero=erect|climb|signal`, also
remembered in localStorage as `demo-hero`). `js/hero.js` runs them. Once one is
picked, delete the other two sections and their blocks in `css/styles.css` and
`js/hero.js`. Big Shoulders Display is loaded only for Steel & Signal; drop it
from the fonts link if that concept goes.

## Mobile hero layout: D · Side rail

Below 64em (1024px) each concept's sketch (`.hero__sketch`) sits in one of four
layouts, set by `data-layout` on `.heroes`: `stack` (A, text then sketch),
`scrim` (B, sketch behind a dark panel), `viewfinder` (C, cropped window above
the text) and `rail` (D, narrow strip on the right). In every layout the sketch
stays visible and takes touch (drag across it; tap Erection Sequence to
rebuild). Desktop is unchanged.

**D · Side rail is the live layout**; the other three are kept: all four have
their CSS block, their `LAYOUTS` entry and their entries in both `VIEWS` tables.
Two constants at the top of `js/hero.js` decide what is live:

- `LAYOUT = 'rail'` — the active layout. Change this one word to try another.
- `LAYOUT_REVIEW = false` — `true` brings back the review controls: the
  "Mobile layout" button in the `.review-dock`, `?layout=` and the remembered
  choice in localStorage (`demo-hero-layout`).

While `LAYOUT_REVIEW` is false, `?layout=` and any stored value are ignored and
the layout button stays hidden, so the page always opens in `LAYOUT`.
`data-layout` in `index.html` is set to match; `js/hero.js` rewrites it on load.

To settle on one: in the "Hero: below 64em" block of `css/styles.css` keep the
shared rules and that layout's block, delete the other three, and fold its
`[data-layout]` selectors into plain ones; in `js/hero.js` keep only its entries
in the two `VIEWS` tables and remove `LAYOUTS`, `LAYOUT` and `LAYOUT_REVIEW`.
When the hero concept is settled too, delete the `.review-dock` (markup, CSS,
and the switcher block in `js/hero.js`).

## Motion on touch screens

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

## Reduced motion means gentle motion, not none

Many Android phones report `prefers-reduced-motion: reduce` (Battery Saver
switches it on), and stopping *all* motion for them made the page look dead.
So for visitors with the setting on:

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

## Blog: the site-log index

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

The four articles are general UK guidance (Highways Act s.169, the Work at
Height Regulations 2005 and HSE's scaffolding pages), with no council-specific
fees. Their dates (7 Nov 2026) are placeholders.

`.post__meta` / `.post__tag` are still used by `blog.html`; the rest of the old
`.post` card CSS went with the card grid this replaced.

## Tool calls

Keep tool responses small: request the narrowest scope that answers the
question, and narrow further before retrying a call that came back truncated.

### `mcp__claude_ai_Figma__get_design_context`

Before calling it:

- Scope to the smallest node covering what you are implementing. Call
  `get_metadata` first to get the child node id and pass that — never a whole
  page or top-level frame; a full page frame overflows the 25,000-token limit.
- Leave `forceCode` unset. It overrides the server's own size guard and forces
  a full code dump on nodes that would otherwise return metadata only.
- Pass `excludeScreenshot: true` on repeat calls for a node whose render you
  have already seen.

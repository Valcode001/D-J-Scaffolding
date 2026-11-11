# D&J Scaffolding landing page

Static site: `index.html`, `blog.html`, `css/styles.css`, `js/main.js`, `js/hero.js`. No build step.

## Hero under review (2026-11-07)

`index.html` carries three hero concepts (Erection Sequence, The Climb, Steel &
Signal); a floating switcher cycles them (`?hero=erect|climb|signal`, also
remembered in localStorage). `js/hero.js` runs them. Once the client picks one,
delete the other two sections and their blocks in `css/styles.css` and
`js/hero.js`. Big Shoulders Display is loaded only for Steel & Signal; drop it
from the fonts link if that concept goes.

## Mobile hero layouts under review (2026-11-11)

Below 64em (1024px) each concept's sketch (`.hero__sketch`) sits in one of four
layouts, set by `data-layout` on `.heroes`: `stack` (A, text then sketch),
`scrim` (B, sketch behind a dark panel), `viewfinder` (C, cropped window above
the text) and `rail` (D, narrow strip on the right). `?layout=` picks one; it
is remembered in localStorage (`dj-hero-layout`). A second button in the
`.review-dock`, shown only below 64em, cycles them. In every layout the sketch
stays visible and takes touch (drag across it; tap Erection Sequence to
rebuild). Desktop is unchanged.

Once a layout is picked, in the "Hero: below 64em" block of `css/styles.css`
keep the shared rules and that layout's block, delete the other three, and
fold its `[data-layout]` selectors into plain ones. In `js/hero.js` keep its
entries in the two `VIEWS` tables and remove `LAYOUTS`. When both the concept
and the layout are chosen, delete the `.review-dock` (markup, CSS, and the
switcher block in `js/hero.js`).

Duplicated from the FirstFix landing page (`StudioProjects\firstfix-landing`) on
2026-11-07 and re-skinned for D.J. Scaffolding Limited, Bristol (company no.
04427074). This is not D&J Scaffolding S.E. Ltd (Kent, no. 17566764), an
unrelated company.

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

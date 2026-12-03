# Device track

更新：2026-12-03。

`/device-track` is the global serial-number search surface for product and
logger SNs. It maps `view/device/Track.vue` from the read-only online source to
the shared WattDesk data-page shell.

## Contract

- Search endpoint: `GET /plant/product/search/{sn}`. Input is trimmed and
  searched after a `300ms` pause; the active request is aborted when the query
  changes so an older response cannot replace newer results.
- Permission: `Device_track`. The online helper treats a permission that is not
  configured at all as enabled; only an explicit `isGranted: false` denies the
  page. A permission inspection failure shows a retryable access error rather
  than opening search. An explicit denial also hides the sidebar entry.
- Searchable fields: product SN and logger SN.
- Results expose subtype, connection state when reported, product SN, logger
  SN, model, firmware, hardware and related-plant state.
- Serial numbers are copy controls. A current-account plant opens in the
  existing plant-tab flow using the first accessible Overview / Devices / Site
  details permission, matching the online landing-page order. Unlinked,
  external and unknown relationships stay informational.
- The clear X empties the input, hides results and aborts the previous search.
  Connection states reuse the shared animated `createConnectionGlyph`; plant
  links use a solid hover underline while serial links stay dashed. Card header
  and grid row spacing is 14px.
- The entire lookup area is a focus target. The first click on the heading,
  search field or empty area focuses the input; the placeholder is cleared while
  focused and restored on empty blur. Permission loading never pre-disables the
  field or consumes the first click.
- The empty query keeps only the heading and the shared default 46px search
  field. It does not autofocus on entry, so the placeholder remains secondary
  grey until the user clicks. It does not show a separate placeholder card,
  supporting paragraph or helper line under the field. Loading, no-result,
  error and Retry states remain in-page. The initial page does not issue a
  search until the user enters a serial number.
- Stub results cover online, offline, unreported, unlinked and external-plant
  cases. Live reads use the controlled test API only.

## Visual boundary

The page uses the shared 40px data-page header, 46px default search field,
scroll feedback, discussion card surface, semantic status colors and existing
opaque icon masks. The `600px` search column sits above the vertical centre
using a viewport-relative rise; a `648px` scroll container keeps 24px on each
side for the glass shadow, and results continue below it. The heading is inset
by the search field's 23px capsule radius. The page itself stays transparent
over the workspace panel.

The search field locally reduces glass depth feedback to approximately
`1.015 × 1.009` on hover and `1.038 × 1.026` while pressed. These variables are
scoped to `.device-track-search`; shared glass tokens remain unchanged.

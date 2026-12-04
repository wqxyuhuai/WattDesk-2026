# 更新记录

## 2026-12-04

- Completed the 2026-12-04 rules archive using only the currently accessible conversation, current worktree, runtime code, focused tests and landed documents. Consolidated the final Organisation / Your teams master-detail geometry, independent scrolling, reveal/shadow behavior, company expansion and selection, Team / Visitor row semantics, fixed contact columns, skeleton profiles, account/profile synchronization, Gender naming, relative-time helper, shared transition API, test-only write boundary and responsive breakpoint. Updated AGENTS, the design system, current status, user requirements, component contracts and the Organisation README; stale status/time columns, `Title`, `1090px`, intermediate contact widths and inner-scroll descriptions are explicitly superseded. Inaccessible parallel conversations were not reviewed. This archival pass changes documentation only.
- Hid member and visitor creation timestamps across Organisation: both time DOM nodes and grid columns were removed, allowing contact and Plant access columns to reclaim the released width.
- Completed the latest `/teams` interaction pass: selecting a company now expands its direct children in the same action, selected company rows use a fully rounded left/right pill, the index removes its trailing blank band and rail inset so scrolling reaches the workspace bottom, and empty Visitor sections hide the explanatory sentence while retaining the section heading and count.
- Refined `/teams` again from the latest browser annotations. The company canvas now fills the page bottom and no longer clips its edge shadows; its list receives the shared 24px top fade after scrolling under the search header. The company index widens responsively to `clamp(272px, 18vw, 320px)`, the `800px` detail column is centered in the remaining right-hand area, and the detail scrollbar moves to the far-right workspace edge. The stacked breakpoint is now `1359px`.
- Reworked the selected `/teams` state from the latest browser review. The company index now docks to the workspace's left edge, while the detail becomes a fixed `800px` content column anchored to the right with its own scroll viewport. The selected view disables outer page scrolling, both side rails extend to the workspace bottom, the detail viewport reserves `24px` shadow gutters, and the company panel no longer clips the search field shadow. The initial selection transition now moves the full list left while expanding into the fixed master-detail composition.
- Fixed Organisation row interaction details: Own company no longer creates an inner detail scroll trap, Team email keeps a shared left edge shifted 16px inside its 190px column, email/phone share identical default typography and color, and hover highlights only the item under the pointer.
- Fixed Organisation self-profile refresh: the latest Account Center result is merged into both loaded Organisation team datasets and the matching row rerenders immediately, without a manual page refresh.
- Refined the `/teams` master-detail flow from browser review. The unselected company list now fills the same `800px` page column as `/organisation`; the first company selection contracts the list to the left index slot and reveals the detail beside it, while later company changes keep the old page in place until the new data returns and reuse the shared Inverter settings `260ms` opacity crossfade. The constrained detail layout now stacks identity, contact, time and Plant access without overlapping text, and leaving pages are layered absolutely so the crossfade never inserts a vertical reflow.
- Finalised the Organisation Team contact grid after removing the time column: a 52px contact inset plus the 8px grid gap produces a 60px email-column start interval, email is fixed at 190px with a shared left edge shifted 16px right, the email-to-phone gap is 58px for roughly 75px visual separation, and phone numbers use a fixed 112px left-aligned subcolumn. Rows without phones keep the 190px email viewport and ellipsize long addresses.
- Refined Organisation row content again: account-status pills are removed from Team and Visitor, missing phone numbers no longer render a `--` placeholder, and the widened nowrap Plant access column keeps counts such as `3 plants` on one line. The two remaining email/time/options columns reclaim the removed status width.
- Replaced the mismatched Organisation loading state with coordinate-matched `organisation` and `organisation-tree` skeleton profiles covering the logo, title and Company ID, six metadata slots, directory heading, person rows and 34px company-tree rows.
- Optimised Team and Visitor row density and full-name previews: both grids now use tighter 8px gaps with wider 210px identity and 136px time columns plus content-sized phone columns; timestamps stay fully visible and truncated contacts retain their full hover value. Full-name popovers size to their content and inherit the hovered name typography instead of a fixed-width Footnote style.
- Refined Visitor plant access: empty access now renders `--`, available plants open on hover or keyboard focus without a click, the popover heading is removed, and pointer transit into the popover keeps it open.
- Corrected the salutation field semantics across organisation and profile editing: add-member, add/edit-visitor and account-profile dialogs now label the selector **Gender** and expose the accessible name **Choose gender** instead of **Title**.
- Refined Visitor plant access for the latest review: options now use the shared 18px circular check treatment instead of native square checkboxes, the picker stays fixed at 210px while loading/error/content swap inside it, and member/visitor timestamps use relative `Created … ago` copy with the absolute value retained in the title. Member deletion remains hidden to match the online source.
- Corrected organisation account permissions and ordering: both disclosure states use a 1px optical baseline and the right-pointing state raises another 1px; signed-in users only see Edit profile / Modify password and reuse the Account Center password dialog; permission icons inherit exact row text color; and Team/Visitor ordering is now ADMIN, self, active, disabled with stable ties.
- Added Visitor row actions and stable status ordering: every permitted visitor row now exposes Edit / Reset password / Disable-Recover / Delete through the shared Options menu, with matching visitor APIs, confirmation dialogs and refresh behavior; both Team and Visitor sort Active before Disabled.
- Corrected the latest organisation edge cases: the shared disclosure baseline and right-pointing state both move up 1px, Title select shadows remain unclipped, long member/visitor names ellipsize within the identity column and reveal in a glass tooltip on hover, and the live preview was restarted for the new visitor plant-options proxy route.
- Removed the redundant company-logo label and format hint from the company editor, leaving the centered preview and action; the Title selector field no longer clips its shadow, and the live preview server was restarted so the current process loads the updated `POST /user` proxy allowlist.
- Added the organisation visitor-creation flow and refined section disclosure behavior: Visitor now has a permission-gated add control, plant search/multi-select from the available-plant API, `POST /visitor/save`, list refresh and a copyable credentials dialog. Team/Visitor are separated by 24px instead of a rule, and the shared disclosure glyph now rotates smoothly between states.
- Tightened the organisation layout to the final 800px content column, and made email copy controls hug their text instead of filling the whole email grid column, removing unnecessary trailing whitespace.
- Fixed the organisation add-member flow end to end: the title selector now fills its compact column without trailing space, Title / Name / Email show required marks, the test proxy explicitly allows `POST /user`, and a successful add opens a copyable credentials dialog with account, email, default password and login URL.
- Matched the company-editor logo block to the contact-profile dialog: the rounded preview, label, format hint and upload action now form a centered vertical stack, with the button directly below the preview copy.
- Refined the Team and Visitor directory into a cleaner header-free list: the entire column-header row is removed; normal-case gender titles and complete names use 14/510 with ADMIN on one line; positions sit below the name on one shared left edge and disappear when empty; the 32px avatar outline is reduced to .5px; email receives priority width so common addresses show in full, with phone as the secondary column; status shifts 8px toward time; created time stays readable after status; all row/header separator rules are removed; and light-theme subtitles/positions now use Secondary instead of low-contrast Tertiary. The disclosure arrow now sits immediately after the section title with a 2px optical drop, while the permission-aware add-member button aligns with the row Options column. Add-member uses the online `Add_company_account` role gate, submits `POST /user`, refreshes the list, and opens copied account credentials.
- Consolidated the company metadata again: removed the standalone map address, hid the duplicate country entry, and moved the full address into the right side of the third information row opposite `Created on …`. Address now uses the same 16px icon, 13px Secondary text, and click-to-copy behavior as the rest of the metadata. The map pin now centers on the Company ID row, with the map bank shifted and slightly enlarged to follow that focus.
- Added optional website URL validation to the company editor. HTTP(S) URLs, bare domains, and domain/path values are accepted; unsupported protocols, whitespace, credentials, and hostless text show an inline error and block save.
- Refined the organisation overview metadata: removed the duplicate Country entry already shown in the map address, moved creation time into the left column as `Created on …`, and retained the compact 2/2/1 three-row rhythm. Company editing now includes logo upload through the test OSS avatar path with a rounded-rectangle preview and initials fallback.
- Archived the completed organisation-page state to local tag `organisation-pre-linear-2026-12-04`, then rebuilt the page around a Linear-inspired no-container layout. The content column now matches Site details through the shared 1000px page-content token; the company logo sits above the name and ID, followed by six details in two compact columns and three rows with matching neutral 16px icons and Secondary text. Desktop top breathing room is 100px with Edit aligned to the logo top, bottom breathing room is 80px, the Hero shares a 12px horizontal inset with the directory, and the title-to-information gap is 40px. The map-backed company region is transparent and borderless, starts at the top edge and dissolves into the workspace on the left, bottom and right without a closing rule; the pin centers on the company name and 13px Secondary address text sits outside the fade mask, moves inward, and aligns its row bottom to the information group. Team and Visitor management now form one continuous transparent, header-free directory with hover surfaces instead of separate card shells; all existing editing, permissions, reset-password, copy, disclosure, visitor-access and scroll interactions remain intact.
- Added company-logo editing to the organisation dialog with a 72px rounded-rectangle preview, initials fallback, JPEG/PNG upload through the existing test OSS avatar path, immediate preview replacement, and `PUT /company` persistence of the resulting URL on save.
- Refined the company information and permission flows from the latest review: arranged the four short company fields on the left with Website and Created as long-form fields on the right, moved the map address inward and increased its type size, opened all member dividers and hover fills across the card, removed the collapsed-card bottom rule, enlarged and lightened the collapse arrow, restored the shared disclosure growth animation, rebuilt Manage access with the Site details Owner permission rows and lock icon, enlarged destructive-confirm icons, and added the post-reset account-credentials dialog.
- Fixed organisation-page scroll instability on the 202-row live company. Removed per-row `content-visibility` height estimation, disabled elastic transforms on the main and company-tree scroll viewports, and lazy-mounted member-option Glass Surfaces only near the viewport. Twelve consecutive wheel steps now advance by 520px each, visible rows stay at 64px with zero inter-row gaps, page content keeps `transform:none`, and no scroll blank/button ghosts remain.
- Refined the organisation dialogs and row interactions from the browser review: rebuilt company and account editors on the shared 640px dialog form with company/user semantic title icons, removed collapsed-card trailing space, made member hover fills span the full card width, added the online Manage access action alongside edit/reset/status operations, and added a Quick search open/focus/Escape regression for `/organisation`.
- Refined the organisation pages from the browser review: moved Website into the fifth equal-weight information slot, restored the hero Edit action with a shared company-edit dialog and `PUT /company`, moved member and visitor totals into card subtitles, made both cards collapsible with right-edge disclosure arrows, aligned card headers with row content, opened the header and row dividers to the intended card edges, added 36px member Options menus with profile/account/password/status actions, and moved the page scroll rail to the far right of the full workspace with a 24px outer gutter.

## 2026-12-03

- Completed a final 2026-12-03 rules archive from the currently accessible conversation, current worktree, runtime code, focused tests and landed documents. Consolidated the final Inverter settings CT Self-check cards/history, Battery parallel/enable behavior, and standalone stub/visual-only close rules; removed stale live Battery Protocol and hidden standalone close descriptions from active state/navigation docs. Inaccessible parallel conversations were not claimed as reviewed. This archival pass changes documentation only.
- Restored the shared top-right close control on the standalone `/settings` inverter preview. The control keeps its full hover, press and focus feedback but is visual-only in standalone mode, so clicking it neither dismisses the window nor navigates to the plant list.
- Fixed blank standalone inverter previews when the browser retained a `test` data-source preference. `/settings` and both setup previews now force bundled fixture data so they no longer request missing `p25` live records.
- Completed the Cell / Module balance final integration pass. Cell balance now enforces page + read permissions before loading, keeps Ongoing and Finished failures isolated, serializes mutations and refreshes, preserves per-plant time zones, filters empty cell clusters/modules, supports a route-backed task detail URL and protects unsaved drafts across both tabs. The Battery creation dialog now exposes `Create plan / Task history`, scopes history to `subSysId`, and uses the same 36px segmented control, 680px shell, scroll gutter, top fade, row grouping, footer actions, task detail and status layout as Module balance. Module history End now refreshes an already-open task center, and both creation dialogs share cross-tab unsaved protection.
- Unified the Cell / Module balance dialog shell through `wd-balance-dialog`, added the shared `createSerialQueue()` and `setControlLabel()` helpers, and reused `createScrollFeedback({topFade:24})` across dialog lists, histories and details. The shared dialog segmented control keeps equal-width full-span geometry and restrained outer-only hover / press scaling while preserving the distinct cell-matrix, module-table and task-status business models.
- Completed the 2026-12-03 rules archive using only the currently accessible conversation, worktree diff, runtime code, focused tests and landed documents. Consolidated the final Cell / Module balance dialog and task-center rules, removed superseded tab labels, hidden-switch behavior, temporary modal heights and duplicate inner gutters, and recorded the remaining shared-component and API boundaries. This archival pass changes documentation only.
- Restored the Battery parallel switch from live subsystem capability data and added independent `Battery Enabled` controls to each split battery input. Each disabled input now collapses to its enable row while preserving saved settings, and the duplicated `Battery Protocol` row was removed from settings and initialization.
- Rebuilt CT Detection Self-check from the CT PRD and browser review: preserved Current Mode / Direction check, replaced the old L1/L2/L3/Last check table with vertically stacked success and failure result cards plus a five-row paginated history, made both result cards content-driven with no stroke and shared CT status icons, kept the success finish time visible, supported multiple wrapping error tags in result and history rows, and added focused desktop/narrow regressions. This remains a local preview; real CT history reads and `CT_SCAN_ENABLE` firmware writes are not connected.
- Split organisation management into two routes: `/organisation` now shows the signed-in company directly, while `/teams` keeps the lower-company list with details loading only after selection. Current-company reads use `/company/current` plus `/company/v2`; the Teams list continues to exclude the current company root. Both reuse the existing company, team, visitor and Mapbox views, and the local test proxy now includes `/company/current`.
- Restored sidebar context on refresh: when the active route belongs to a collapsed navigation group, the shell now expands only that group and synchronizes its ARIA, hidden and inert state. The default collapse rules are unchanged when no grouped route is active, so Home still starts with Teams collapsed. Added route-level regressions for direct and refreshed Teams routes.
- Replaced the Wattsonic Technology Coming soon route with a real organisation page. It now reads the 125-node company tree, company overview, team and visitor lists from the controlled test APIs; switching a company performs fresh reads and keeps list-level failures scoped to their own cards. Added keyboard tree selection and search, a Plant info-matched Mapbox hero, visitor plant links through the existing plant-tab flow, access-aware sidebar visibility, shared loading/error states and responsive layouts through 520px. Added organisation adapter / repository boundaries, proxy whitelist entries, a dedicated browser regression and screenshots; company and account writes remain out of scope.
- Removed the sidebar account placeholder flash on refresh. Authenticated page loads now synchronously hydrate the last real `/user/current` identity from a small local account cache; when no cache exists the account control stays hidden until the live response arrives. Login changes, logout and password changes clear that cache to prevent cross-account leakage. `dataSource=stub` always uses the demo account and ignores stale real-session storage, avoiding an empty account control on port-4175 stub pages. The account disclosure arrow is now a masked `currentColor` icon from its first frame instead of a raw `<img>` that could briefly paint as a black square. Made `updateAvatar()` idempotent and transition-safe: the same source reuses the painted node, changed sources retain the old avatar until the replacement is ready, and initials stay hidden behind a neutral circle while loading. Added regressions for delayed user responses and stable avatar-node reuse.
- Raised the sidebar account-position text just above tertiary contrast by mixing 80% tertiary with 20% secondary. The light-theme alpha moves from 0.30 to about 0.36 while remaining clearly below secondary; name, avatar and disclosure-arrow behavior are unchanged. Added a Home regression that bounds the final alpha between the two semantic label levels.
- Fixed inconsistent Plants → Devices row-divider thickness at fractional device-pixel ratios. The persistent gradient line now uses a masked `2px` `border-top` instead of a `1px`-high background layer, so Chrome snaps every card boundary and Cluster rule to exactly two physical pixels while preserving the 64px end fades, first-row hiding and drag-placeholder opacity handoff. The first pass unified the lines at one physical pixel, but review found it too thin; the final two-pixel rule keeps the boundaries consistent and readable.
- Added the online Cell balance task-creation flow to Battery rows in Plants → Devices. The action requires `Cell_balance_read + isBalanceBtnDisplay`, loads multi-cluster cell matrices through `GET /balance/task/multi/cell/info/{subSysId}`, and opens a shared temporary dialog with cluster tabs, per-cell selection, cluster/row select-all and reset, Adaptive cycle input, keyboard navigation, loading / error / Retry and read-only states. Submission requires `Cell_balance_set`, posts only selected clusters to `/balance/task/multi` as `{bcuSn,nestedBalanceList,targetCount}`, resets after success and refreshes an already-loaded Cell balance task center. Device and repository regressions cover the stub flow, exact API contract, task-center update and 420px layout; no real shared test device was written.
- Refined the Cell balance creation dialog from browser review: matched Module balance plan's 760×680px dialog size, reused its stacked `plants-device-field` anatomy with the `cycles` unit inside a left-aligned input, removed helper copy, capped the cell-selection card at 600px, sharpened summary/SN/count contrast, changed both bulk labels to `Select all`, and aligned count/select/reset controls in a fixed right-aligned grid with content-sized grey buttons. Added cross-dialog size, field anatomy, contrast, label, button sizing and alignment assertions plus refreshed screenshots.
- Unified the Module balance `Balance time` control with the Cell balance `Balance cycles` control at `132×36px`, with the unit inset and value left-aligned. Added a cross-dialog control-width assertion.
- Added Battery-side manual Module balance plan creation from Plants → Devices. The
  Battery action appears only with `Module_balance_read` and `canModuleBalance`,
  loads clusters / BMUs through `GET /ops/autoBalancePlan/module/info/{sn}`, and
  creates the plan through `POST /ops/autoBalancePlan/multi/manual`. The shared
  dialog defaults to one hour, allows at most two BMUs per cluster (evicting the
  earliest choice), requires at least one module, covers loading / empty / error /
  read-only states, and opens the task center after success while preserving the
  Devices tab. Route-mock coverage verifies the exact payload.
- Finished Module balance plans now label module progress `Balanced n/total`;
  Automatic plans without `createName` display `System`.
- Completed the Module balance parity and resilience audit. Battery module lookup
  now uses `productSn`, creation opens a task center filtered to that Battery, and
  the page verifies permissions before requesting task data instead of failing
  open. `stop` and `multi/manual` now require truthy responses, module selectors
  lock during submission, existing `isBalance` modules are visible in the creator,
  and task/detail polling pauses while the document is hidden.
- Added plant-timezone hydration for cross-plant Module balance tasks, reset the
  access and task caches on login/logout/password changes, and added route-mock
  coverage for distinct `sn / productSn`, permission failure before data fetch,
  filtered post-create tasks, null write responses and in-flight selection locks.
- Completed the 2026-12-03 rules archive using only the currently accessible conversation, worktree diff, runtime code, focused tests and landed documents. Consolidated the final Shared Modal background behavior, Cell balance loading / danger action, Device track, and Module balance task/detail rules; removed stale Coming soon descriptions for Module balance and Device track; documented reconnect/fallback, serialized End, accessibility and list-performance rules; and recorded the cross-plant timezone contract as pending. Recorded that Cell balance keeps its unavailable / Retry state because the user clarified the observed outage came from their local network; no Cell balance sample fallback was adopted. Inaccessible parallel conversations were not claimed as reviewed. This archival pass changes documentation only.
- Fixed the shared full-screen modal backdrop animation in system Chrome. The backdrop no longer interpolates `backdrop-filter` blur or tint on entry, which caused a gradually blurred layer to composite into a sudden darker frame. The completed frost layer now fades in by opacity with a linear rhythm while blur, saturation and tint remain fixed. Shortened the entrance into a faster staggered rhythm: backdrop `220ms`, content `300ms`, panel `360ms`. Added a shared animation-contract regression that samples the entrance frames and verifies only opacity changes. The user manually verified two pages and approved retaining this final timing; the specific page names were not provided.
- Refined Module balance task details from the browser review: removed the duplicate BMS subtitle, converted plan metadata into a vertically centered left-packed fixed-gap row with an auto-width Mode pill and no divider, made Plant use the default primary ink while linking back to its plant tab, aligned the `Balancing n/total` header to the voltage text's measured glyph edge while keeping its left position fixed, shortened the 8px-separated progress bar to preserve a wider right inset, kept the title/reference/status in one explicit grid row, hid the whole status group for zero-module tasks, left-aligned every module state icon/label, stretched the Modules card to the detail body with one bottom action inset, and centered the no-module copy in its remaining card area. List and detail End actions now reuse the solid red Logout-style danger button. The loading skeletons now reuse the loaded list's group-content spacing so their cards no longer touch the section headings. Initial test-mode connectivity failures now fall back to clearly labeled read-only sample tasks with an in-place Reconnect action; later refresh failures retain the existing list. End writes are serialized, module/task lists expose list semantics, and task rows use content visibility to reduce off-screen paint work.
- Replaced the Device track Coming soon route with a real product / logger SN search page. The page uses the shared data-page header, compact search field, discussion-card results, semantic connection colors, scroll feedback and responsive field grid; serial numbers copy to the clipboard and current-account plants open in the existing plant-tab flow.
- Added Device track adapter and repository boundaries for `GET /plant/product/search/{sn}` and the online `Device_track` permission semantics. Input is debounced by 300ms, prior requests are aborted, generation checks reject late responses, and explicit loading, empty, error Retry and permission-denied states remain visible.
- Added `verify-device-track.cjs` coverage for deterministic stub results, copy, plant navigation, request failure / Retry, 520px responsive layout and a real controlled-test search. No production API, formal permission or device write is used.
- Refined Device track from the latest browser review: the idle placeholder card and the helper line below search were removed. The search/result column is capped at a visible `600px`, and the search area is placed above the vertical centre with a viewport-relative rise while retaining the same position when results open beneath it.
- Restored Device track's search field to the shared 46px default height and removed the remaining title description. The scroll container is now 648px wide around a 600px visible column, leaving 24px on each side so the glass shadow is not clipped.
- Fixed and regression-tested Device track clearing so the X empties the input and results. Replaced static connection dots with the shared animated connection glyph, changed plant-link hover to a solid underline, and tightened card vertical gaps to 14px.
- Made the complete Device track lookup area activate the input on the first click, including title and blank-area clicks. Focus clears the placeholder, empty blur restores it, and permission loading no longer disables the field before access resolves.
- Split the Device track empty-result explanation before `Check the SN and try again.` so the recovery instruction starts on its own line.
- Moved Device track clear handling into capture-phase pointerdown and click paths so successful-result and accessibility activation both erase the value synchronously, before the next paint or focus handoff. Added independent successful-result regressions for normal click, pointerdown-only activation, and keyboard Enter so the embedded-browser failure cannot silently return.
- Updated the shared search surface so placeholder text follows the search icon into Labels/Primary on hover and focus-within, using the common hover duration and easing.
- Indented the Device track heading by the search field's 23px capsule radius so the title aligns with the rounded search surface instead of its outer rectangular edge.
- Removed Device track autofocus so the entry state keeps its secondary placeholder until the user clicks. Completed the page review optimizations: permission checks now fail closed with Retry, explicit denial hides the sidebar entry, plant links use the first permitted Overview / Devices / Site details landing page, updates with existing results show a search-icon spinner, plant ownership is tri-state, Unreported has a dedicated neutral signal animation, long metadata stays on one line, and the page uses searchbox plus aria-live semantics. Fixed connection-bar animation for muted-opacity values other than 0.3.
- Reduced the Device track search field's local glass hover and press scale to about `1.015 × 1.009 / 1.038 × 1.026`; other shared glass controls keep their original depth feedback.
- Replaced the Module balance Coming soon route with a real task center. The new page mirrors the online `ModuleBalance.vue` hierarchy while using the current WattDesk page header, disclosure, row, button, modal, scroll and permission systems. Ongoing / Finished plans share one six-column model; the detail modal shows plan metadata plus each BMU serial, voltage and balancing state.
- Added module balance adapters and repositories for `POST /ops/autoBalancePlan/list`, `GET /ops/autoBalancePlan/detail/{planId}` and `GET /ops/autoBalancePlan/stop/{planId}`, with `Module_balance_read / Module_balance_set` permission handling, deterministic stub tasks, an End confirmation and silent post-write refresh.
- Added `verify-module-balance.cjs` coverage for stub and route-mocked list/detail/end flows, 503 Retry, read-only permissions, 1180px content geometry and responsive light-theme cards, and moved `/module-balance` out of the Coming soon routing assertions. No shared test device was written; the stop command is mock-verified only.

## 2026-12-02

- Completed the 2026-12-02 rules archive using only the current accessible conversations, worktree diff, runtime code, focused tests and existing documentation. Consolidated the final workspace-tab identity and unsaved guard, Plant context one-row/status/timezone/live-clock/icon rules, the reverted Plant context `5px` spacing experiment, Fault/System log/Service tickets route-backed Modal behavior, first-frame `New ticket`, Operations content-driven card heights, device product ordering/drag stability, four-digit Check code, narrow Tag dialogs, and Energy trend / Statistics final boundaries. Removed stale claims that Plant `/logs` and `/tickets` were placeholders or that Fault Overview used internal scrolling; corrected stale equal-height Operations and System log typography descriptions in the long-term rule documents. Inaccessible parallel conversations were not claimed as reviewed. This archive changes documentation only and does not modify runtime code, UI, assets or tests.
- Finalized the second 2026-12-02 archive pass against the current worktree and focused regression assertions: all three Operations cards use a `20px + 6px` header; Service tickets renders every Ongoing row with a `2px` row gap, full-bleed square hover, stable orange `ONGOING`, and a `translateY(-6px)` empty-state optical lift; System log keeps the fixed dark frosted terminal, SF Pro typography, left time column, `8s` latest-8 polling and opacity-only `1100ms` LIVE pulse; all three section Modals overlay an already-mounted Overview instead of rebuilding it. Removed stale `/logs` placeholder, 36px ticket-header, monospace log, internal-scroll and `transform:none` claims from long-term rules. Only rule documents changed in this archival pass; inaccessible parallel conversations were not reviewed or inferred. `npm run check` and `git diff --check` pass after the documentation update.
- Restored the Overview Service tickets empty card to the same 80px height as the empty Fault card. Its title keeps the shared 12px top inset and 20px heading row, while the text-only empty copy is vertically centered in the remaining body and then optically raised by `6px`.
- Connected Fault & warning to the controlled Ongoing, Closed month index and on-demand month APIs, mapped `logType=3` to Fault and moved the shared DTO, month grouping and rendering paths to real test data. Added request generation checks so late system/month responses cannot overwrite a newer `subSysId`, and added document-level Escape handling for the route-backed modal.
- Unified plant-bound time formatting around the plant IANA timezone across Fault, Overview logs, Plants absolute times, Site details, embedded Service tickets, device firmware and Energy trend. Statistics now uses the plant-local current date and blocks future periods in its Next control, day grid, month/year choices and picker paging.
- Stabilized the full browser suite around real transitions and asynchronous first frames: Following shortcuts expose their plant names in stub mode, scroll/feedback and exact color checks wait for their real state, nested timeline loading has a longer test budget, and theme screenshots ignore only one-channel antialias jitter.
- Restricted the Plants Overview Service tickets summary to Ongoing tickets only. Closed tickets never appear in the summary, a closed-only plant shows the single-line `No ongoing service tickets` state, and the full Plant Service tickets Modal keeps its existing Ongoing / Closed filtering and `No service tickets yet` empty state.
- Reworked the Fault & warning Overview summary: counts now sit on the right and event rows retain only title and code. Rows use a 30px height, zero vertical inset, 16px horizontal inset and zero extra row gap, so the latest visual pass removes the previous looser rhythm without shrinking the full-width hover target. Hover is a square full-bleed surface, and the no-fault state has no hover fill. The card no longer scrolls; dense event lists fade into the card bottom via a gradient mask. Operations cards now use content weights so a multi-error fault card shares remaining space with System log while Service tickets stays compact.
- Made the Fault & warning Overview card content-driven for short alert lists. With one or two ongoing alerts it now hugs the header and 30px rows, with a 10px breathing inset below the final row, instead of receiving a large share of the Operations column; three or more alerts still share the remaining height with System log, while the empty state stays at 80px. Added a browser regression for the compact two-alert geometry and bottom inset.
- Added direct Fault detail routing: clicking a specific Overview event adds `faultId`, opens that event in the route-backed Modal, survives refresh, and clears the parameter when returning to Overview. Clicking the card background still opens the full list.
- Tightened the empty Operations states to `80px`: an empty Fault card and an empty Service tickets card release the remaining height to System log. All three card titles keep the same `12px` top inset. The Fault check glyph and copy share one vertical center; Service tickets remains text-only, centers in the remaining body and applies the final `translateY(-6px)` optical offset.
- Removed three unused Plant detail runtime SVGs and their stale source-manifest entries. The stub preview now passes all 48 test suites, `npm run check`, `npm run audit:assets` with zero unused/missing assets, `npm run build:site:public`, and `git diff --check`.

## 2026-12-01

- Completed the 2026-12-01 day-end rules archive using only the accessible conversation, current worktree diff, runtime code, focused tests and existing documentation. Consolidated the final rules for canonical workspace-tab identity, physical-product device ordering, Energy trend online parity / Cell / Balance / fullscreen / separators, Battery and Heater Statistics, shared popover placement and chart primitives; corrected stale component and preview README descriptions. Recorded superseded implementations and unresolved production / permission boundaries. This pass changes documentation only and does not modify runtime code, UI, assets or tests.
- Tightened the flat Battery/Heater chart readout independently from its Metrics menu: the readout now uses content width with a `220px` minimum and `280px` maximum instead of the fixed `340px` menu width. Metric labels remain complete while the large label-to-value gap is removed. Added a focused width and overflow regression.
- Simplified the Balance Function table to match Fault & warning time formatting. The `CELL / FROM / TO` header row is removed, each row now shows the Cell label plus one combined range, same-day end times collapse to `HH:mm`, cross-day end times keep the full date, and the compact 10px column gap remains.
- Eliminated the Balance tooltip's first-frame jump by removing its CSS bottom anchor and measuring while `visibility:hidden`; the panel becomes visible only after final top/left coordinates are written. Added browser assertions for the hidden pre-position state and visible final state.
- Aligned the Battery cluster menu visibility with the online `ChartsHeaderNew.vue` rule: the System/Cluster caret and menu now appear only when `clusters.length > 1`. Zero- or single-cluster Batteries keep the unfiltered System scope without a redundant Cluster choice, while the Cell data menu retains its own multi-cluster selector. Added pure condition tests for 0, 1 and multiple clusters.

- Fixed the System / Cluster menu attachment by removing a page-level `offsetX:0` override. In the shared popover controller any finite offset disables `_autoOutside`; omitting it restores standard start-edge placement with a 30px outward corner offset. Added a geometry regression against the trigger layout edge and computed radius.
- Reworked the Energy trend pinned-readout close control as a 20px circular Glass Surface with a smaller 10px X glyph. The plot drag handler now ignores pointerdown inside the readout, preventing pointer capture from turning a close click into a new pinned selection. Added browser coverage for the glass material, button/glyph sizing and actual close behavior.
- Replaced the System / Cluster selected indicator with the shared circular `selection/check-circle.svg` mask, matching the project's standard radio/selection check treatment while keeping the compact shared menu layout unchanged.
- Tightened the Cell and Balance readouts from the latest visual review. The large Cell module card now has no border, edge shadow or surrounding outline and keeps only its neutral background and `7px` bottom radius. Cell tiles split their module into two equal columns with a small 10px middle gap, no vertical row spacing and a 1px bottom line; balancing tiles round all four corners. The Balance Function panel now uses content-driven width capped at `440px`, with a `285px` scrolling body, sits 8px above the hovered status rectangle and paints above the control row.
- Optimized Energy trend for dense real-world series. SVG paths now use a shared `createSampledSmoothPath()` helper with an adaptive 96–1200-point display budget while preserving bucket extrema, null gaps and the untouched source data for hover, tooltips and export. Axis labels now size from the measured container and cannot overlap; hover readouts and axis resize work are rAF-coalesced. Scale extents use single-pass scans, overlap detection uses bounded samples, Cell layouts are no longer scaled twice, and Realtime polling skips line entrance animations while shortening auxiliary blocking to 320ms and removing duplicate Fault rendering. Added chart-primitive sampling regressions and real-API point-density assertions.
- Corrected the Battery system scope selector to match the live hierarchy. Battery trends now default to the truly unfiltered `System` scope, expose `System`, `Cluster #1`, `Cluster #2` and additional clusters through the shared menu-list/36px-row anatomy, and update the System segment label to the selected cluster. Selecting System clears `bcuSn`; selecting a cluster applies that cluster to normal trend queries and export. The compact menu removes the oversized direct-row spacing and added browser regressions for option order, default scope, shared row geometry, label updates and restoration to System.
- Rebuilt the Cell voltage readout around the approved module-card reference: selected modules now render as horizontal cards under a Cluster SOC summary, each showing Module Voltage, optional module-balance status and all 24 cells in two columns. Balancing cells are highlighted in place with a soft accent-red row and are no longer duplicated in a separate list. Reworked the Balance status tooltip into the requested `Balance Function` table with `CELL / FROM / TO`, metadata-derived intervals and the shared green balance glyph, and kept the tooltip host mounted when the balance SVG is re-rendered. Added focused browser regressions for three module cards, 24 readings per card, inline balance highlighting, no duplicate balance list and the balance table structure.
- Completed the remaining non-permission Statistics parity work. Energy trend now supports the fifth Cell `Balance status` category through `/tsd/bat/cell/balance`, renders it as a titleless strip of discrete horizontal balancing intervals rather than a 0/1 line, exports cell data as `BATTERY_MODULE + bmuSns`, folds multi-cluster selection into a caret on the System segment with `bcuSn` propagation, and shows a latest-cell snapshot in Realtime mode. Inverter Month/Year Grid usage now renders distinct purchase and injection bars in Separate and Combined views, failed aggregate refreshes keep the previous chart with a visible retry state, and shared SVG/readout construction moved to `chart-primitives.js`.
- Extended the Energy trend and Statistics top separators to the content-panel edges, reduced the visible lines from 2px to 1px, and switched them from a translucent token to the same opaque theme-derived separator color. The original 2px border remains as a transparent layout track while an absolute pseudo-element uses `border-top:1px solid` for the visible line, preserving content geometry, avoiding a double line and snapping both lines to the same physical pixel at DPR 1.5. Added a focused browser regression for full-bleed geometry, 1px authored height, transparent layout track, identical color and DPR 1.5 used width.
- Refined Battery and Heater Statistics from the final browser annotations without changing Inverter Statistics. Battery now uses the supplied coal, CO2 and tree SVG geometry as theme-aware masks, unifies every primary value at 18px/590 and every caption at Caption1/Regular, widens the centre split, tightens the readings-to-trend gap, and keeps the environmental list inset. Heater now uses a wider 36px ring-to-content gap with tighter internal title/value/label spacing, aligns each period title exactly to its ring top, and replaces three equal-width metric tracks with content-sized tracks distributed evenly so the perceived gaps are smaller and equal. The focused Statistics regression now covers icon provenance, font roles, split/gap geometry, visible metric gaps, exact title-to-ring alignment and both device layouts.
- Fixed live workspace tabs disappearing on refresh. Cold-start title resolution can now fall back to the persisted tab title instead of discarding plant/ticket tabs while async data is still loading; plant title lookup also reads the detail cache. Added a real-test-API regression that opens two plant tabs, refreshes, and verifies the complete tab set, order, titles, active tab and stable ids are unchanged.
- Rebuilt the Energy trend line layout across Inverter, Battery, Heater and Cell charts. Same-unit metrics now share one scale, nearly overlapping series receive distinct adaptive vertical lanes with compressed amplitudes, dense 24-cell charts keep restrained lanes, and every data path uses smooth cubic segments. Hover/readout and split charts reuse the same mapping while displaying raw values. Added a focused cross-device regression.
- Reworked Energy trend series strokes for dark mode with a per-color oklch luminance floor instead of global mixing or brightness. Sample colors retain their hue and chroma while dark-blue series are raised to a readable minimum lightness at 82% opacity; light mode continues to render the source colors at 72% opacity. Main and split data strokes are now a slimmer 1.6px. Added dark/light color and cross-device line-width regressions.
- Reworked and user-approved the Energy trend fullscreen exit after the previous blur-and-restore sequence still felt discontinuous: the current fullscreen view is captured as an inert visual snapshot while the live trend returns to its grid placeholder immediately. The snapshot now crossfades in place over 120–160ms without scaling, translation, blur or non-uniform compression. The existing fullscreen entrance scale/blur is unchanged. Export busy state continues to force the download glyph and spinner to the shared blue accent at full opacity.
- Centralized the wide-popover outside-offset rule in `registerPanel()`: default `start/end` panels now align to the trigger edge and automatically extend outward by their computed corner radius when wider than the trigger. Explicit `offsetX`, `alignRight`, `alignAnchor` and special placements remain overrides, so page components no longer duplicate fixed offsets.
- Removed Energy trend tag-toggle jitter by updating the existing tag DOM in place instead of rebuilding the list and remounting glass. Trend reloads now preserve tag nodes when the same tag scope is already loaded, while only genuinely changed capsule widths use the shared 280ms animation. Tag capsules opt out of the shared glass hover/press scale so the clicked tag no longer grows and then contracts on top of its width change.
- Matched unselected Energy trend tag and add-button text to the inactive detail-tab ink by switching them from the page-specific 72% ink to shared `--wd-label-secondary`. Selected tags remain solid grey with white text.
- Added the online Battery and Heater Statistics modules. Battery now uses a strict 1:1 transparent split: its left half places the two lifetime totals side by side with the trend, while its right half presents three horizontal, icon-led environmental groups with the icon above each value. The trend label moves above the line and a 7px HTML endpoint preserves the circular dot and 1px outline. Heater gives Today and Total two independent groups, each with its own enlarged source ring and three values; each title sits above the data at the right of its ring. Low-value metadata such as firmware, model, running state, heating power and system count was removed. Their Statistics height is fixed at `160px` on desktop and `220px` in the compact viewport, while Inverter keeps its existing `224px / 300px` heights so the extra space goes to Energy trend. Verified with stub and real test-API browser checks.
- Refined wide popover placement with the shared trigger-width check and viewport clamp. Replaced the per-frame DOM reordering in device drag with a list-contained absolute, transform-driven source card and a same-height placeholder, so only lightweight placeholder crossings update layout. Device drag handles align with the product-image center, neighbor cards cross using a 280ms FLIP transform with a soft opacity recovery, and the source card settles vertically into its final slot without a fixed-containing-block horizontal jump. The floating source and placeholder use the opaque panel surface so overlapping content never shows through.
- Added plant-level device ordering across Devices and Overview. Each device row now exposes a filled six-dot drag handle to the left of its product image, supports pointer/touch dragging and `Alt + Arrow Up/Down`, and writes the complete `{subSysId, sorted}` array to `PUT /plant/subSys/sort`. Successful writes re-read the test device list; failures restore the previous order. Overview now preserves the API product order instead of regrouping by device type. Added stub order-sync coverage and a live route-mocked payload regression without modifying shared test data.
- Fixed Energy trend empty and unavailable states sitting in the upper 120px row when Cell mode hid the tag bar. The chart now explicitly occupies the main `1fr` grid row, and centered state content uses shared `--plant-overview-state-padding` / `--plant-overview-state-offset-y` tokens. Split-chart empty states reuse the padding with zero offset, while Operations card spacing remains unchanged. Added a Cell empty-state geometry regression that compares the state center to the full chart center and verifies Reset restores the default cell chart.
- Unified the Cell chart chooser: module choices now reuse the same metric-row style as data categories, use three equal columns, and retain only the last three clicked modules. Moved the System/Cell switch to the left of the Cells/Metrics button, preserved the segmented-control DOM during switching, and added a shared 280ms width/text transition for Metrics↔Cells. Browser regressions cover DOM stability, adaptive width, three-column layout and last-three selection order.
- Corrected the multi-system Energy trend selector typography and placement: compact Selects now use the shared `13/510/18` SF Pro style, and the dropdown explicitly aligns to the trigger start edge with a content-bounded `max(triggerWidth,200px)` menu width. Documented the shared start/end/outside/center/match-width placement contract and added real-API assertions for font metrics and left alignment.
- Applied the placement contract in the shared Select component: ordinary Selects now default to start-edge alignment, while explicit end/outside/custom-width callers remain unchanged. Added the explicit `matchTriggerWidth` option for short local option lists and shared-component regressions for left-edge and exact-width behavior.
- Rebuilt the live Plants Overview device rail around physical products instead of device categories. A plant with five Batteries now exposes five independent rail entries, each identified by `subsystem`; selecting one scopes its statistics and Energy trend conditions to that product, so only its own System/Cell switch appears. Added URL persistence, breadcrumb/subpage propagation, deep-link refresh recovery and real-API/cache regressions.
- Moved the Energy trend system control behind Metrics on the left and split the action row into leading and trailing groups. Exactly two System/Cell conditions now use the shared segmented control with content-sized width; three or more systems use the shared dropdown with an adaptive trigger/popover. Added stub and real-API assertions for control placement, width, and the two-vs-many switching rule.
- Added the online Battery Cell chart mode. Battery system selection now includes `dataType=2` `(Cell)` conditions and disambiguates them from normal Battery conditions by `chartsId`. The `Cells` menu supports Module voltage, 24 per-cell voltage lines, Module balance, Cluster SOC and up to three modules, using `POST /tsd/bat/cell` with `{startTime,endTime,bmuSns}`. Cell mode hides ordinary tags and uses an ungrouped multi-column readout. Added normalized cell DTO mapping, cluster/module metadata, stub and real test-API regressions; the standalone cell-balance history endpoint remains a documented boundary.
- Updated selected Energy trend metric rows in both the Metrics popover and tag chooser to reuse the data-page scope-tab selection style: `Fills/Primary`, primary ink and a 1px `Labels/Quaternary` inset outline, replacing the old `#606060` white-text fill. Browser regressions compare the selected row's background, color and shadow directly with the current page tab.
- Refined the Battery Metrics menu from a uniform single column into a mixed-density layout while preserving API order: SOC, Voltage difference, SOH, Power and Fault & Warnings stay full width, while adjacent related readings pair into equal columns such as CCL/DCL, Max/Min Cell, Current/Voltage, Max/Min Temp and Total Charged/Discharged. Heater remains single-column. Added browser assertions for row composition, equal pair widths, complete labels and unchanged Heater row behavior.
- Fixed long Energy trend tags wrapping into two lines during width transitions. The internal text button now stays on one line, permits horizontal shrink and clips its own intermediate overflow, rather than relying on the shared Glass host whose `overflow:visible` is enforced with `!important`. Added a rapid-toggle regression that pauses a `Total char/disc` width animation at its midpoint and checks single-line text geometry.
- Added a flat Energy trend metric mode for Battery and Heater: their Metrics menus are now narrow, single-column lists without group cards, headings, icons or split actions, while preserving the online API legend order and using frontend-readable names with API-name fallback. Their chart readouts use the same ungrouped order. Also fixed the first render so `defaultShow` filters the series before drawing, preventing the menu from showing the default six Battery metrics while the chart temporarily plots all eleven. Added Battery and Heater browser regressions for width, labels, ordering, no-group structure, single-column readouts and default-series consistency; `verify-plant-detail-overview`, `verify-energy-trend-loading` and `verify:energy-trend-api` pass.
- Refined fullscreen Energy trend split charts: one card spans the full width, two cards split evenly, additional cards use two columns with an odd final card spanning the row, and available vertical space is divided evenly across rows with cards stretching to the bottom edge. Split readouts now preserve their shared Glass Surface by updating only an internal body, with explicit `isolation:auto`; the hover border-color change and dark edge were removed. Readouts stay vertically centered and adjacent to the crosshair on the side selected by the curve direction, with a `10–12px` gap for main/multi-metric views and a compact `6px` gap for single-metric split cards. Main and split data strokes were increased to `2.2px`. Added focused browser assertions for responsive card geometry, bottom fill, material retention, vertical centering, tooltip proximity/avoidance, border stability and line width.

## 2026-11-30

- Completed the 2026-11-30 day-end rules archive using only the accessible conversation, current worktree diff, runtime behavior, focused tests and existing documentation. Consolidated the final Energy trend behavior: 1–4-column complete readouts, Reset for successful empty states (including cleared metrics), fixed-height Fault lanes, fullscreen-only split charts with synchronized time/hover, short fullscreen blur transitions, and split-state teardown on exit. Also promoted the shared popover Escape-consumption rule and corrected stale project-map, AGENTS, Plants README and status entries. This pass changes documentation only and does not modify runtime code, UI, assets or tests.
- Removed the extra gray hover / focus capsule inside the Statistics `Today` period trigger. The outer 36px glass control remains, while only the label and calendar icon change tone; the adjacent previous / next controls keep their own feedback.
- Fixed first-click tag switching by making the complete tag capsule interactive, slowed SOC / trend range growth to the shared 360ms ease-in-out, added calendar bottom breathing room, and rebuilt the trend readout on the current Glass Surface. That pass initially introduced adaptive 1/2/3-column density; it is retained here as history and was later superseded by the final complete 1–4-column readout recorded at the top of this date.
- Tightened the Energy trend Metrics panel to the final 1150px layout, added shared `offsetX` support to shift it one 30px corner radius left from the trigger, raised the borderless card fill to 5.5%, aligned the batch-action row to the first card, restored visible group icons with global neutral tokens inside the portal, balanced cluster labels at 11/590 against 13/510 option text with no truncation, and made the server `groupName` authoritative for placement. The current `tsdType=6` fixture now hides Genset from `dgLight=0`, shows Battery Total Power first, and keeps Inverter Frequency under Backup Load.
- Reworked the Energy trend tag Add / Edit dialog onto the same visual system as the Metrics chooser: removed the subtitle, switched Edit to an edit glyph and Add to a plus icon, replaced the custom name box with the shared 36px Adaptive field without autofocus, reused borderless metric cards, moved the shared scroll rail into a 14px gutter outside the viewport, sized the chooser to complete card rows with no extra bottom padding, moved Delete into the header beside Close, and centered the remaining Cancel / Save actions.
- Fixed the Energy trend blank-loading failure: the error/Retry panel is now actually mounted in the plot, slow loads show a readable message after 700ms, and stalled Fault / replacement requests can hold the main chart for at most 1200ms before the timeseries commits. The real composite-device preview now renders in about three seconds instead of remaining blank for roughly twelve.
- Restored the final Energy trend Metrics hierarchy from the supplied frontend reference: four equal-height desktop columns, direct rows, preserved phase / battery sub-groups, online group order, exact alias and series colors, conditional PV / Genset / Battery / Grid-Tied Inverter cards, single- versus dual-battery headings, unified glass batch actions, one shared scroll rail, and a tag add control matching the 28px tag height. Verified in the real preview tab and through the focused overview and test-API suites.
- Corrected zero-value Statistics rendering: Savings no longer promotes the first row to the solid maximum endpoint when all four values are zero, and Current state normalizes negative sub-0.05 kW readings to `0.0 kW` instead of showing `−0.0 kW`. Added focused browser regressions and verified the live preview tab.
- Removed the cache-revalidation flash across the whole Overview: cached detail now stays mounted while fresh data updates the plant context and Statistics in place, and only structural plant/device changes rebuild the overview. Energy trend and Statistics no longer disappear and remount when the background detail request completes.
- Stabilized the Energy trend refresh sequence: the tag row now reserves its layout from the first frame, the timeline and axis remain in the grid but stay hidden until data is ready, main timeseries plus Fault / replacement data commit in one pass, and the Fault overlay no longer changes chart or Statistics geometry.
- Finalized the Energy trend tag state from the next browser pass: the active tag now uses the shared solid-grey button variant with fixed white label and editor glyphs, clicking it again toggles it off and restores the prior metric set, and the horizontally scrolled tag viewport reserves 16px above and below so the solid-button shadow is never clipped.
- Refined the Energy trend tag controls from the browser annotation: doubled the button spacing to 8px, converted every tag button to the shared glass surface, strengthened the selected tag with a neutral-grey glass tint, replaced the detailed gear with the simpler 16px settings glyph, and animated tag width changes with the shared content-growth timing.
- Tuned the final Energy trend timeline rhythm: inset the plot by 7px so its top and bottom whitespace balance at approximately 7px and 8px, retained the 8px scale-bar offset, and raised the time labels to a final 14px offset with a compact 5px scale-to-time gap. Verified the same relationship with and without the Fault overlay.
- Finalized the Energy trend fault-lane annotations: the overlay now contains only full-width red / orange event bars, with no heading, empty copy, grey plate, inset border, or reserved row when no events are visible. Removed the black outer focus ring from the timeline range handles while retaining their glass, rail-growth, keyboard, drag, and time-tooltip feedback. Updated browser regressions and the current Energy trend contracts.
- Applied the final Energy trend header and tag annotations: removed the visible title and adjacent parameter strip, moved `Metrics` to the far left with a line-chart icon and disclosure chevron, removed the series count, normalized export/fullscreen icons to 16px, replaced the add-tag block glyph with the plain plus asset, and strengthened the selected tag fill/foreground state. Updated the Energy trend tests, design system, page README, user requirements and current status, then refreshed and verified the actual in-app preview tab.
- Reused the Inverter settings SOC range interaction for the Energy trend timeline: click the track to move the nearest handle, drag continuously, commit on release, use SOC-style keyboard/page/home/end controls, show a following Glass time tooltip, render 16px neutral glass handles, and grow the 4px rail/fill to 8px on hover or keyboard focus. The selected range is neutral grey rather than the SOC blue. Added browser regressions and verified in a temporary preview tab without disturbing the user's unsaved settings tab.
- Tuned the Energy trend optical spacing: the download glyph uses a 20px box and the fullscreen glyph a 13px box to compensate for different SVG padding, the time labels shift down 2px, and the tag row keeps a 4px bottom margin. Its initial 10px tag-pill gap was superseded by the final 8px glass-button spacing above.
- Fixed the Energy trend fullscreen control losing its glass circle after entering or leaving fullscreen. Icon state changes now replace only the glyph node instead of clearing the button and its shared `.wd-glass-material`; the browser regression now verifies the material remains mounted in both states.

## 2026-11-26

- Added the missing 2026-11-26 rules archive to the current project index. Consolidated the final shared Adaptive fields / Selects, `.wd-dialog-actions`, primary and destructive button states, business-modal icon rules, account center, authentication foundation, test-session and Plants reload stability, Devices dialogs, Site details editing fields / map behavior and Fault & warning rules. The 2026-11-27 follow-up remains authoritative where it later refined legal-modal icons, notification behavior, Energy trend, Service Ticket or Site details. This archival pass changes documentation only.

## 2026-11-27

- Completed the Energy trend online-parity follow-up: added all 12 online time presets with immediate preset queries and 4-second Realtime polling, click-to-pin readouts, fullscreen, Excel/CSV export, tag scheme CRUD, Fault overlay, device-replacement markers, and sortable split charts with per-card metric, enlarge and close controls. Added blob response transport and the corresponding tag / fault / replacement / download proxy entries; tag writes and export responses are mock-tested without changing shared test data. Corrected the shared date picker to support Energy trend's immediate mode while preserving Home's draft-plus-Apply behavior, updated the actual preview tab, and refreshed the Energy trend contract, API plan, user requirements and project status.
- Applied the final archive corrections: QR-code login is removed from the product rules, legal dialogs use the shared standard title icon with no special exception, and Inverter settings is explicitly a local preview that must not connect configuration read/write APIs. This correction changes documentation only.
- Fixed the notification header colors: the unread badge keeps white text through light-theme hover/focus, and `Mark all as read` no longer applies a component-local blue label override. Extended `verify-notifications.cjs` to cover both states and verified the live preview tab; this archive records the final rules only.
- Completed the final 2026-11-27 cross-document rules archive using the accessible conversation, current worktree diff, runtime code, tests and existing project documents; inaccessible parallel conversations were not claimed as reviewed. Consolidated the final authentication, account center, API, notification center, Energy trend, Cell balance, Fault & warning, Service Ticket, Site details and online-parity boundaries; removed stale account `288px / 56px / role-row`, incomplete profile/password, equal-width notification filter, non-elastic notification list and background-first close descriptions; documented unimplemented production / real-device boundaries and the remaining runtime account-title fallback. This pass changes documentation only.
- Completed a second archive audit that promoted the final Home / Plants / Devices rules, localhost test-session persistence, shared Modal and scroll contracts, Service Ticket attachment keyboard behavior and `service-card` skeleton geometry. Removed remaining Service Ticket README claims that the notification center was still awaiting implementation or that the page still needed to leave Coming soon. Documented that `elastic:false` disables only elastic pull behavior, not `overscroll-behavior:contain`, and recorded the current deterministic `verify-service-ticket.cjs` reply-edit geometry failure as unresolved rather than claiming a passing specialist suite. This pass changes documentation only.
- Completed the authentication-page rule pass from the accessible Figma annotations: login and reset forms remain full single-page forms; registration uses the exported split hero while forms reuse the login geometry; password validation matches the online 6-character uppercase/lowercase/digit rule; legal copy uses the public Wattsonic documents; footer is `Cloud Version 2.0.1`.
- Promoted the final auth interaction rules: the shared searchable Select is an input-only combobox on the trigger (no duplicate popup search), Country is bounded to a shared-scroll suggestion list and matches the trigger width, six-digit company IDs auto-check once, Position / Telephone share an equal row, and the profile step avoids internal scrolling with room for its actions.
- Standardized auth legal dialogs and supporting UI: corrected the `16px` consent rhythm, Agree checks the triggering consent, Disagree clears it, the rail has its own gutter, actions stay inside the modal, and the login footer / Download APP branding use one final visual treatment. Reconciled the stale “all professional steps share one fixed action baseline” wording to the final profile exception and recorded the remaining title-icon implementation drift for a later code task.
- Refined the localized Energy trend from browser annotations: removed the visible system/time source and hidden status sentence, restored header parameter labels and a draggable bottom timeline zoom bar, rebuilt the metric popover as the online grouped card hierarchy with group icons, selected fills and Clear / Select all, and matched the grey frosted 14px tooltip from the original `e-tooltip` styles.
- Localized the Plants Overview Energy trend from the online `PowerOverviewChart`: replaced the placeholder with real test timeseries, default metric configuration, system and metric selection, shared date periods, hover / keyboard readouts, drag zoom / reset, loading, empty and retry states. Added a trend adapter that normalizes both inverter `{time}` and battery `{xaxis, yaxis}` DTOs, a constrained local API proxy entry and a real test-API browser regression. Tags, binary export, fullscreen, replacement markers, fault overlay and live polling remain documented boundaries.
- Replaced the Cell balance Coming soon preview with a localized task center based on the online `Balance.vue` and `BalanceDetail.vue`: ongoing / finished tasks, BMU cell progress, cycle history, permission-gated pause / continue / confirmed end, silent write refresh and retryable loading states. Added balance adapter / repository boundaries, test proxy methods, a table skeleton profile and browser regressions; real writes remain mock-only.
- Refined Cell balance beyond the original table translation: added a three-metric task summary, actionable ongoing task cards with status and progress, a dedicated no-ongoing state, and a rounded dense finished-task surface with identity marks, status chips and restrained progress rails.
- Applied the follow-up Cell balance annotation: removed the three-metric summary, widened BMS SN until it renders in full, preserved a deliberate gap after Plant, and tightened the Cycle / Status / time columns.
- Converted ongoing and finished task groups to collapsible filled headers with solid disclosure triangles and borderless transparent task lists whose rows only gain a rounded fill on hover or keyboard focus. Both groups keep identical columns and Plant data. Added a centered 1180px maximum content width and left-aligned row actions.
- Made Pause / Continue and End equal-width 80px controls within each ongoing task row.
- Reduced the collapsible task-group headers from 44px to 36px.
- Reduced task-status chip labels to 12px / 590 without changing chip geometry or semantic colors.
- Fixed Self-powered callout ordering after share-based sorting. Labels and three-segment leader lines now use the sorted radial slot index instead of fixed source IDs, so `Grid 100% / Solar 0% / Battery 0%` renders as Grid top-right, Solar bottom-right and Battery left without crossed lines. Added source/share data attributes and a zero-crossing regression.
- Corrected the Self-powered source contract: direct source energy now uses `solarToHomeKwh / batToHomeKwh / gridToHomeKwh`; when all three exist and total zero energy, every source displays `0%` instead of assigning a synthetic 100% remainder to Grid. Self-powered excludes Grid from its numerator, and synthetic splitting is fallback-only when a direct breakdown is absent.
## 2026-11-25

- Kept every Grid secondary page populated for the `IT CEI 0-21` local preview instead of replacing them with a no-parameter-set state when IPS has not passed. The preview model now uses an explicitly non-certified local working baseline, while IPS status remains limited to connection eligibility, emphasis and reminders.
- Exposed the two initialization previews under the standalone inverter domain: `https://inverter.carlwang.cn/setup/20kw` and `https://inverter.carlwang.cn/setup/50kw`. The Worker now allowlists these exact paths alongside `/settings`, keeps `/` redirected to `/settings`, and continues returning 404 for `/setup`, unknown setup variants and the rest of WattDesk.
- Matched the initialization and Inverter settings fixed-title divider to card-row separators by switching it from a `height:1px` background to the same `border-top:1px solid var(--wd-separator-nonopaque)` paint geometry; non-integer DPR no longer makes the title line look thicker.
- Completed the final 2026-11-25 rules archive pass from the accessible conversation, current worktree diff, implementation and tests. Promoted the rounded-panel scroll contract — viewport to the inner edge, rail inset separate from content tail, no double bottom band — while preserving the final IPS, check-mark, Adaptive Select, button, initialization and shared-editor decisions. This archival pass changes documentation only.
- Completed the 2026-11-25 rules archive using the accessible conversation, working-tree diff, runtime code, tests and existing project documents. Promoted native-first scrolling, the final dark button optics, Adaptive Select states, circular-check rendering, confirmation rollback, initialization routing/shared editors, BMS and permission fields, transparent wiring assets and completion-page behavior into the canonical rule files; corrected stale Review, white-card, 14px-mask and fully-transparent-inner-glow descriptions. The archive records the passing component, Plants, routing and Inverter settings suites; this archive pass changes documentation only.
- Made shared wheel scrolling native-first: scroll viewports now use passive listeners plus `overscroll-behavior:contain`, while Inverter settings uses a lighter `1.5 / .08` boundary-feedback threshold so the first wheel step is visible without blocking native input. Shared component, Plants, routing and Inverter settings regressions pass.
- Fixed the `IPS Check Record` scroll bounds: the scroll viewport now reaches the modal's bottom edge, while the rail and content separately use the same `22px` inset. This removes the fixed empty band in the initial state and still keeps the final protection-card row fully visible at the bottom. The narrow group title no longer creates horizontal overflow, and the IPS regression checks desktop and narrow rail/card geometry.
- Replaced the initialization step-completion CSS mask with a 16px inline `currentColor` SVG using the same supplied check-circle path and `shape-rendering="geometricPrecision"`; the integer CSS box maps to whole device pixels at the current display scale and removes visible circle-edge softness in dark mode.
- Fixed the fuzzy and jagged circular check marks used by Running Mode, Grid profiles, MPPT selection and shared Select options. Both check assets now use one even-odd negative-space path, and selected marks no longer stack an element border radius or inset ring over the SVG mask.
- Corrected the initialization dark-theme review: unavailable future-step icons now use the same readable `72%` primary ink as their labels instead of the shared disabled quaternary colour.
- Removed the white private surface from Battery / MPPT wiring cards so they reuse the same `.isw-panel` fill and shadow as adjacent setting cards; the four supplied wiring illustrations are converted to transparent PNGs using edge-connected background removal, preserving white areas enclosed by product outlines.
- Added `scripts/make-initialization-illustrations-transparent.py` and updated the setup source manifest with both original-source and runtime PNG hashes/bytes. The obsolete JPG runtime copies were removed; the external supplied originals remain the source of record.
- Fixed Adaptive Select hover, press and expanded feedback in dark mode for Economic Schedule and ToU rows: stronger neutral fill and border plus a neutral-black contact shadow. The previously approved light-mode interaction colours were restored unchanged.
- Hardened the initialization and Inverter settings shared logic without changing the approved visual layout: completion now closes automatically after the visible three-second countdown and the shared glass button can close it immediately.
- Extracted schedule validation, start-time sorting, timeline segments and the Economic Discharge battery-export confirmation into `schedule-editor.js`; setup and settings now consume the same rules instead of maintaining separate branches.
- Extracted battery field/entry/validation definitions into `battery-editor.js` and Grid profile normalization/filtering into `grid-profile-editor.js`, so setup and settings consume the same field contracts and profile states.
- Added BMS Communication, Battery Protocol, Import Permissions and Export Permissions to both setup and settings, including the BMS-to-protocol lock, Economic Discharge confirmation, conditional field visibility, readable Operation Log labels and 128px Battery Protocol geometry.
- Added explicit Running Mode wire-value metadata `[0, 1, 2, 3, 4, 6]`; Off-Grid remains value `6` while Forecast Mode is not implemented.
- Shared confirmation dialogs now route Escape, backdrop or other unresolved dismissal through `onCancel`, so export-permission rollback also works when the user dismisses instead of pressing Cancel.
- Extended initialization and settings regressions for MPPT-empty blocking, empty-plan inline errors, permission confirmation cancel/Escape/Continue, Battery Protocol width, mode wire values and setup completion auto-close.
- Scoped the shared primary / `danger-solid` white rim, inner and optical highlights to the light theme. Dark buttons use a brighter default `0.38 / 0.24` rim, `0.21 / 0.11` inner and `0.15 / 0.075` optical highlights, with an additional hover/focus glow field and inner edge response; the component regression asserts both blue and red buttons share the idle and hover optics. The final dark idle and hover states were accepted by the user on 2026-11-25.
- Aligned every mini numeric field on Grid Connection to the right: the fields remain `128 × 36px` at the row edge, while `justify-content:flex-end` and right-aligned input text keep each value and unit together at the field's right edge.
- Added two route-backed initialization previews: both use four MPPT inputs and parallel grouping; `/setup/20kw` has one battery path while `/setup/50kw` has two.
- Added the parameter-setup wizard shell, five fixed commissioning steps, a conditional Economic / ToU schedule step, review and local success state. The flow reuses shared buttons, switches, selects, segmented controls, time-range control, scrolling and Glass Surface.
- Added model-specific Battery and MPPT wiring illustrations from the supplied 20 kW LCD and 50 kW no-screen artwork, with an explicit variant mapping and source manifest.
- Added `tests/verify-initialization.cjs` covering both routes, hardware-specific counts, conditional schedule insertion, review/apply, images, light theme and narrow layout.
- Tightened the wizard against browser annotations: removed the redundant header kicker, description, model summary, divider and step counter; restored `Parameter Setup Wizard`; reused the settings sidebar, fixed title layer, main-panel surface and centered action bar; and added a regression assertion that step changes keep the dialog rectangle stable.
- Completed the second initialization annotation pass: restored the top-right close action, kept unavailable steps readable while non-interactive, adopted the shared search field, removed the Grid duplicate headings, enabled the scrolled title blur/divider, switched selected markers to check-circle and clipped the lower content corners.
- Unified the remaining initialization pages on the Inverter settings page,
  group, panel, row, segmented and schedule-form contracts; removed page intros,
  nested Battery cards and step-number trailing values; enabled the shared search
  hover/press motion; and corrected both 20 kW and 50 kW to four MPPT inputs with
  parallel grouping.
- Extracted the parallel MPPT picker and group lifecycle into the shared
  `components/mppt-group-editor.js`; Inverter settings and both setup previews
  now use the same two-channel picker, disabled-claim state, add action and
  danger group deletion behavior.
- Restored the setup Economic / ToU schedule to the settings interaction model:
  `24h Overview`, power information, circular add action, danger row deletion,
  start-time ordering, mode-dependent power/PV visibility and row-level
  validation. A pending edited range is committed before `Next` so an invalid
  draft cannot silently advance.
- Verified the setup title/action Gaussian blur and rounded dialog frame in a
  real scrolled browser state, removed the duplicate Grid profile-list bug and
  kept the MPPT source segmented control content-sized.
- Expanded `tests/verify-initialization.cjs` for single-list Grid selection,
  shared MPPT grouping, Running Mode growth, schedule add/delete/sort/error
  behavior, backdrop blur and the unchanged settings-page MPPT consumer.
- Completed the next annotation pass: removed the standalone Review step so the
  last settings page owns Apply; rebuilt completion as the supplied centered
  success screen with a `Close (3s)` countdown; moved schedule errors directly
  under their time fields; consolidated MPPT switch, hint and groups into one
  settings card; aligned the switch with its title; halved setup title spacing;
  and made both wiring illustrations full-width shared card surfaces.
- Finalized the initialization review: reset step scrolling to the top, trimmed
  the rail gutter, added row spacing and stronger future-step ink, made wiring
  cards use the white shared surface, added shared content-growth motion to all
  conditional switch regions, rounded the action-bar bottom corners, and
  simplified completion to a check-only icon, raised content and the default
  shared close button without a white inner panel.
- Completed the final completion-page and navigation pass: restored the black
  circular check icon without reflection, enlarged and raised the copy, removed
  the action divider and blur band, moved the default shared glass countdown
  action upward, aligned the ToU PV switch with its header, and extracted the
  settings crossfade into `components/settings-page-transition.js` for reuse by
  both the full settings page and the setup wizard.
- Removed the dark completion page's inner top outline, reduced the circular
  check to `52px`, and nudged the finished content slightly downward while
  retaining the raised glass action button.
- Added the Italy CEI 0-21 `IPS Check` secondary page under `Grid & Protection`. The entry is hidden for other grid codes, disabled with save guidance while Italy is an unsaved draft, and enabled after saving.
- Added required-check emphasis and the settings-open reminder driven by `IPS_Selfcheck_Require`, with device offline taking priority over all self-check states.
- Added the IPS operation card, eight protection-result cards, shared progress/result states, and the `IPS Check Record` modal. The local run simulates `Italy_SelfTest_Enable` and keeps results transient rather than dirtying normal settings.
- Exposed `IT CEI 0-21` as a clearly labelled local `Preview only` profile so the IPS UI can be reviewed without copying another country's certified protection values.
- Removed the standalone last-check hint, moved `IPS Check Record` into the fixed title row, kept every Grid secondary page visible for the Italy preview with IPS Check last, and rebuilt the record modal around the same summary/card/group/scroll language as the settings page.
- Standardized the `IPS` mark in both the operation card and record summary to neutral secondary grey instead of blue.
- Added `tests/verify-ips-check.cjs` and updated the Inverter settings contract, functional audit, copy audit, and current-status handoff.

## 2026-11-24

- Reworked the Dynamic ToU chart hierarchy: Buy uses a 2px primary step line with a restrained area fill, Sell uses a 1.5px secondary line, the six semantic modes return to the plot background at 8 percent without a separate rail, compact lowest/peak Buy summaries sit above the plot, and hover adds a 16 percent active-mode column tint with the Glass tooltip but no vertical dashed guide. The `24h Overview` heading is now 13px, and the summary aligns to its text edge with a tighter 16-18px gap. The user-annotated legend structure remains unchanged. Rollback archives were created at `Backups/WattDesk-before-tou-chart-redesign-20261124-171242.zip` and `Backups/WattDesk-before-tou-mode-background-20261124-172410.zip`.
- Completed the 2026-11-24 final rules archive using the accessible conversation, working-tree diff, runtime code, tests, and project documentation. Consolidated the final ToU table/time-control/error/tooltip contracts, shared primary and danger glass highlights, Economic kW hierarchy, and already-implemented power, battery, MPPT, reset, Wi-Fi, toast and edit-field rules into the existing canonical documents. Reconciled the bottom-scroll easing to `--wd-ease-content-settle`, documented the shared Select description anatomy, and promoted the final ToU theme-color/crisp-mode/outer-edge-fade behavior plus the `24h Overview` optical alignment into the page contract. This archival pass changes documentation only.
- Applied a 2px right and 3px down optical correction to the Dynamic ToU `24h Overview` title against the schedule-table content edge without moving the chart or table layout.
- Corrected the Dynamic ToU chart after review: the six operating-plan bands now use existing theme tokens at 20 percent and keep crisp boundaries between modes; only the chart's outer side edges fade into the panel. Buy and Sell return to `Accents/Blue / Orange`, the 250px plot height is restored, and the original single-flow legend returns with 6px mode dots.
- Corrected the Dynamic ToU `24h Overview` against the live WattDesk page and source bundle: Buy and Sell are two 96-point stepped 2px price lines (`#0A84FF / #FF9500`), the plot background carries the current plan's operating modes at the live `20%` tints, the axis has six currency-labelled ticks, and the current-time divider was removed. The live mode palette is now `#808080 / #AF52DE / #FFCC00 / #28CD41 / #FF2D55 / #00C7BE`; legend line samples and mode dots match the live geometry.
- Refined the Dynamic ToU chart after browser annotation: axis and legend copy is 11px, mode legend dots use their matching semantic colors, Buy uses a cleaner tariff-step series while Sell uses a natural high-precision curve, Today/Tomorrow expands with a 12px Refresh gap, and Advanced Settings now uses the shared settings-card surface with a masked right chevron.
- Returned Manual and Dynamic ToU to the standard 640px settings column with a rebalanced five-column schedule table. Advanced Settings now uses 13px text, an 18px chevron and a non-scaling neutral hover fill; the Tomorrow empty state is a compact shared panel with standard title/message typography; starter periods are intentionally uneven.
- Tightened the Dynamic ToU schedule so complete time ranges fit at 640px, made the 48px Advanced Settings card tint as one surface, aligned the chart axis to the content edge, stabilized the Sell series into half-hour steps, and added a 15-minute snapped hover/keyboard inspector with a shared Glass Surface tooltip.
- Left-aligned all six price-axis labels to the content edge and increased the five-column schedule gap from 8px to 12px while preserving the 640px container and unclipped time fields.
- Connected the Advanced Settings full-card hover to the shared 240/360ms fill contract, moved Back into the fixed Advanced title position with an 18px shared chevron, rebuilt Time Settings from the schedule-table grid, standardized price-source select widths at 220px, and replaced the Extra Charge hover note with a complete shared information modal.
- Aligned Advanced Back to the content edge, enlarged its label, made label and chevron reach primary ink together, tightened the Extra Charge info gap, converted Intelligent Mode to a standard settings panel with 30px group spacing, and rebalanced Time Settings label-to-mode and kW-to-PV spacing.
- Ensured every Time Settings mode name fits, restored a small four-to-eight-pixel Extra Charge info gap, and gave the scrolling Advanced header a 90% panel-background underlay so its Gaussian blur no longer exposes a transparent colored strip.
- Kept locked Time Interval values readable, aligned Time Settings with the standard 24px settings-card content line, and reduced the Advanced header underlay to 72% so the retained 18px Gaussian blur remains visibly real.
- Added optional descriptions to the shared Select menu and compacted Control Mode to 288px, shared 10px padding and 1px row gaps, with concise 11px explanations beside every control mode.
- Expanded the Advanced scrolled-title blur and underlay to the full content pane, moved the Back chevron to a 4px optical right shift without changing its layout box, and kept the blur beneath the Back title so the label remains visible while scrolling.
- Completed the post-archive rules consolidation using current accessible conversations, the working-tree diff, runtime code and tests. This archival pass changes documentation only; the synchronized `.wd-edit-field`, toast, ToU, power-point and effective-value implementations were completed before it.
- Added explicit point contracts for the four Active Power Dispatch settings, `Output_Capability_Mode` and `DRM_SET`. `DRM_SET` is now `0=Off / 1=DRM / 2=RCR`; Output Capability remains firmware-pending.
- Changed the status window and `Currently effective` section to consume device-reported RO telemetry for `ActivePower_Effective_Limit`, `ActivePower_Limit_Source` and `ActivePower_PV_Curtailed` instead of deriving those values from writable settings.
- Replaced the ambiguous `Grid-tied point now` headline with `Effective active-power limit` and reduced the chain to the three device-reported values in result-first order.
- Refined the categorical `Limit source` row: it keeps no numeric progress track, spans the former track region, shows a semantic status dot and one-line label, and shares the same right edge as numeric values.
- Reordered the effective values to result-first (`Effective power limit → Limit source → PV curtailed`), removed the duplicate Dispatch setpoint row, moved the blue emphasis to the primary result, and normalized the card-to-note distance to the shared `10px` note gap.
- Unified every `.wd-edit-field` variant under one shared state and motion contract. Direct inputs, composite fields and select triggers now inherit the same `380ms` disclosure transition without page-specific class registration in `motion.css`.
- Moved field state colours into shared `.wd-edit-field` custom properties, added a stable transparent `1px` outline for interpolated focus feedback, fixed nested placeholder styling, and kept focus at the reviewed `1px` width instead of inheriting a browser `2px` outline.
- Added `npm run audit:motion` and `tests/verify-edit-field-motion.cjs`. The audit mounts native, composite and select field variants in Chromium and verifies hover, leave and focus intermediate frames plus reduced-motion behaviour.
- Data-page toasts now align vertically to the currently visible breadcrumb title using its measured rectangle and the toast's rendered height, instead of relying on a fixed top offset.
- Unified all site toasts on the shared Glass Surface controller. The material is mounted before the first display, and entry keeps the glass fully opaque while only the text fades and the whole toast moves by `4px`. Exit now fades the complete toast, text and material together, so an empty glass pill cannot remain after the copy disappears. Vertical padding is reduced to `8px` for every toast, including Inverter settings.

## 2026-11-23

- Added two `ToU Mode` settings entries with trailing `Manual / Dynamic` values. Manual implements the shared 24-period schedule editor, six submodes, interval lock, battery power and PV forbidden controls; Dynamic implements Today/Tomorrow pricing, threshold visualization, Advanced Settings and generated schedules.
- Dynamic ToU now includes Manual, Duration, Percentage, Fixed and Intelligent control modes. Intelligent Mode follows the confirmed cloud behavior: the cloud chooses every period's mode and parameters and sends the complete plan to the device without local high/normal/low fields.
- Refined ToU from annotation review: removed the redundant mode intro, reused the Economic Schedule overview card and shared time-range wheel, filtered wheel values by the selected interval, seeded all six modes with one period each, narrowed the time column, reduced converted-kW type, right-aligned Add, and unified destructive menu/confirmation styling with persistent white text.
- MPPT & Strings now separates five MPPT inventory status points from four parallel-group points. The cloud derives the actual MPPT count by counting inventory values other than `5`; group operations write only the separate group assignments.
- Parallel MPPT now generates input rows from that count, puts its explanation under the title, shows an `MPPT Group 1` placeholder for larger hardware and opens a compact two-channel picker below that shared Select trigger.
- MPPT group values reuse the Scan interval Adaptive Select, a 14px arrow and 8px action gap. Picker rows place text on the left and the Running Mode check-circle marker on the right; cross-group members stay disabled and use tertiary text without an `Already assigned` label.
- MPPT selection now retains the last two choices automatically, and the Group 1 placeholder keeps a disabled option button. The picker narrows to 220px and follows the shared end-aligned 30px radius offset.
- MPPT empty-group error insertion and removal now use the shared 280ms content-growth animation, including cancelling the first picker with no MPPT selected.
- Shadow scan now supports All MPPTs Control and Individual Control. All mode uses one switch and interval; Individual mode creates per-channel switch and interval controls from the inventory-derived MPPT count.
- Shared bottom-scroll handling now exposes explicit hold/settle APIs for synchronous content replacement. Switching Shadow scan from Individual back to All at the bottom no longer clamps immediately; it preserves the old range and follows smoothly to the new bottom.
- MPPT Add aligns to the option menu edge, Delete group uses the promoted shared danger menu state, and the empty-group error has equal top/bottom spacing.
- Device Features now places `Backup Output` between `Allow grid / off-grid switching` and `Unbalanced output`. It controls backup-side energy output through a shared switch and participates in normal page-scoped save, dirty and operation-log behavior.
- A running inverter blocks both Backup Output directions before the switch changes. The page shows a shared single-action Depth Reveal notice with the supplied enable/disable safety copy, a notification bell and a full-width blue `OK`; acknowledging it does not bypass the safety guard, so another attempt still shows the notice until the inverter is stopped.
- Shared `createConfirmDialog()` now supports `showCancel:false` for acknowledgement-only notices with one full-width `OK` button. The notification bell mask is generated from the existing `asset-32.svg` source.
- Battery settings now follow the hardware topology before dependent controls: `Battery configuration → State of charge → Battery heating`. Single-path and parallel hardware use `battery.common`; disabling parallel on a two-path device splits brand, current and heating into Battery #1 / #2. Unsupported hardware omits the parallel switch and remains split.
- Grid-tied and Off-grid SOC are intentionally device-level shared settings in `battery.soc`; they never split with Battery #1 / #2. Defaults are `10–80% / 20–90%`. Start and End may cross and are sorted after commit; only equal values are invalid.
- SOC uses a neutral grey empty track and shared theme-blue fill. The line is `4px` at rest and `8px` only when hovering/focusing the line's 24px hit band or an endpoint; hovering elsewhere in the card no longer thickens it. Hovering the track enlarges both 16px Glass Surface endpoints, while release settles through the shared 420ms spring. The endpoints have stronger small-disc blur, rim and inner highlights and no inner dot. Endpoint hover opens a following Glass `SOC <n>%` chip and leaving closes it; click does not control visibility and dragging keeps it open. The chip is an absolute content-layer overlay with no layout height, a 2–4px handle gap, and the shared `wd-glass--surface wd-glass-popup` material. Its host uses `isolation:auto` so the backdrop blur is actually sampled. Material and blur are applied immediately at entry with no backdrop-filter transition; text follows by 70ms, and exit reverses that order. Drag renders continuously and reports the nearest whole percentage with no integer or ten-point magnetic snap. Keyboard movement stays at one point.
- SOC track clicks now move the nearest endpoint. The two endpoints may cross and are sorted after commit so the smaller value becomes Start; equal endpoints show an error and block Save. Numeric reverse entry uses the same sorting. Tick labels are smaller, use secondary ink, and align to their true percentage positions with a tighter card tail.
- `Battery Brand` now uses the standard `128px` field width, matching the numeric current fields below it.
- Consecutive cards in one settings group now use half the standard card gap (`15px` instead of `30px`) across the page, including the SOC pair and Parameter Export contents pair.
- Added parallel battery operation, battery brand, maximum charge/discharge current and per-battery Keep Warm controls. Removed the old global Battery heating switch from Device Features.
- Added the parallel master-communication battery capability. Normally the UI remains one complete common configuration while reads/writes target the resolved master battery. When the master cannot be detected with parallel enabled, the same card shows the approved cable/power verification warning and hides Battery Brand plus both current fields; SOC and heating remain. The p25 preview now defaults to the resolved `bank1` state; the unknown-master warning remains covered by model-level regression instead of being the normal demo default.
- Refined the unresolved parallel-master warning to compact `13 / 400 / 18px` footnote text with a `12px / 4px` vertical rhythm. Only the divider below the parallel switch remains; the bottom divider is removed and the card tail is tightened to approximately `5px`.
- Strengthened the unresolved parallel-master warning icon by routing the semantic source through the shared opaque-mask generator. The icon now uses the full accent orange instead of inheriting the original SVG's `30%` fill alpha.
- Locked the unresolved-master fallback behavior: turning Parallel Battery Operation off restores both complete, fully editable `Battery #1 / Battery #2` configuration cards and removes the warning instead of leaving the split settings blocked.
- Expanded the Inverter settings regression to cover one-path, parallel, split and unsupported-parallel model states, known/unknown master communication batteries, SOC editing/validation, dependent card order and dirty return-to-baseline behavior.
- Completed the 2026-11-23 rules archive without changing runtime code: consolidated Battery topology, shared SOC editing, crossable endpoints, tooltip glass/isolation and entry sequencing, percentage tick alignment, compact tick typography, and no remote-publish policy into the existing project rules. Removed conflicting stale snap/validation wording.
- 接入 1120 增量的 `Limit basis`：Export limit 新增 `Total / Per phase` 共享分段控件，默认 Total；`limits.basis` 已进入模型、Save/Cancel 和 Operation Log。p25 预览按三相机型且支持按相配置，单相隐藏和固件不支持时禁用分支已覆盖。
- 文案保留 1120 的全部限制：按相闭环固件要求、固件不支持提示、三相平衡输出按最轻载相限总功率、弃光可能增加，以及只在电网或电表要求时使用。
- 1120 原型与更新说明哈希已加入 `SOURCE-MANIFEST.md`；功能、文案和页面契约同步更新。实施前存档为 `Backups/WattDesk-before-1120-limit-basis-20261123-110928.zip`。

## 2026-11-20

- 完成日终规则归档（仅文档）：按当前可访问对话、`0dadb92..6db9ed2` 提交、当前工作树和验证结果，提炼 Inverter settings 的最终功能、视觉、组件、独立预览、发布与防回归规则；更新 `AGENTS.md`、`DESIGN-SYSTEM.md`、`ARCHITECTURE.md`、`COMPONENTS.md`、`PROJECT-MAP.md`、`PROJECT-STATUS.md`、`ROUTING.md`、`DEPLOYMENT.md`、`USER-REQUIREMENTS.md`、`LESSONS-LEARNED.md` 与 `INVERTER-SETTINGS.md`。本次未修改运行代码、UI、路由实现或部署配置。
- 发布 Inverter settings 设计预览到 Cloudflare：主站为 `https://wattdesk-preview.carlwang.cn/home`，独立设置预览为 `https://inverter.carlwang.cn/`。独立 Worker 只允许设置页与静态资源，其他 WattDesk 页面返回 404；页面仍复用同一设置模块、数据和更新路径。独立预览底部增加离底边 `32px` 的主题按钮，每个新标签默认浅色，并仅在当前标签页会话内记住切换结果。
- 完成 Inverter settings 资源与文档整合：建立备份快照；把分散在 `AGENTS.md`、`DESIGN-SYSTEM.md`、组件手册、需求记录与页面 README 的页面专属规则收敛到 `docs/INVERTER-SETTINGS.md`，页面 README 改为指针；文案、功能和来源分别保留在 `COPY-AUDIT.md`、`FUNCTIONAL-AUDIT.md`、`SOURCE-MANIFEST.md`。新增 `settings-options.js` 统一预览枚举，渲染与日志格式化共用；删除无引用 CSS 类和重复枚举字面量。页面视觉与交互保持不变，专项测试、时间测试、资产审计和静态规范检查通过。
- 完成 2026-11-20 全量规则归档（仅文档）：以当前可访问对话、工作树 diff、运行代码、专项测试和现有文档为依据，补齐今日最终规则分类索引、明确废弃方案、未决边界和输入错误态防回归经验；明确设置页首次进入从顶部、回访恢复自己的滚动位置。本次未修改运行代码、UI、交互、资源或测试。
- 修复 Inverter settings 与设备当前运行模式不同步：设置窗首次打开从设备模式初始化，当前 `ToU mode` 显示为 `ToU`；保存 Battery、Networking 等非模式页面不再改写设备运行模式。普通页面 Save 现在按当前页作用域生成 Operation Log，列出每个变化字段及保存前后值。
- 修正设置合法值：`Command timeout` 允许 `0` 表示不超时，固定功率因数和 cos φ 曲线允许负 under-excited 值；Devices 的 Check code 掩码长度跟随实际四位值。后端点位 `label / unit / min / max / step / enumList` 仍列为生产接入约束，本地范围只作为 preview fallback。
- Inverter settings 按本轮标注统一文案：`Feed-in` 全部改为 `Export limit / Import & Export Limits`；Running Mode 六个选项对齐线上；Economic Schedule 使用 `Charge by PV Only`；MPPT 字段改为 `MPPT Input / MPPT #1–#4 / Parallel MPPT Operation`。Grid & Protection 门禁改为读取 Devices 同一设备的 4 位 `Check code`，Parameter Export 日期统一为 `YYYY/MM/DD`。改动前/后及未决项记录在 `src/pages/inverter-settings/COPY-AUDIT.md`。
- 修复 Grid & Protection 正确解锁时门禁卡向右跳位：在二级栏展开前记录卡片屏幕中心，退场期间使用临时位移补偿内容列宽度变化，卡片保持原位淡出，并在动画结束后清除补偿。
- 优化 Inverter settings 的 Running Mode 选择动画：卡片生长/收起统一为 `320ms` shared panel duration/easing，展开和收起共享同一时间轴，避免 expansion / collapse 一快一慢；说明文字只保留透明度变化。动画中再次切换模式时，从当前可见高度与说明透明度续接，不再先跳到上一目标。
- 修复共享滚动反馈在快速连续和反向滚轮时的迟滞：普通滚动与回弹阶段滑块都在下一动画帧跟随最新 `scrollTop`；弹性状态下反向输入立即清除 pull 并把滚轮交还原生 viewport；轨道滚轮按 `deltaMode` 换算为像素距离。Inverter settings 左右栏及所有复用该组件的滚动区同步生效。
- Inverter settings 的保存、取消与 dirty 状态改为按当前页面隔离：`Save` 只提交当前主页面或 Grid 二级页，`Cancel` 只回滚当前页。当前页有未保存修改时，主页面和 Grid 二级页切换都会先弹出共享确认层，提供 `Keep Editing` / `Discard Changes`；Discard 在点击当下恢复当前页基线并立即启动目标页转场，确认层退场与切页并行，右上 X 仍检查全局未保存状态。
- 修正 Inverter settings 上下窗倒影的实现方式：不新增独立渐变层，直接调整既有的 `.isw-main-shell` 向上 `box-shadow` 为 `0 -10px 28px -10px`；浅色使用 `22%` 黑、深色使用 `34%` 黑，两种主题都保持黑色。保留 `1px` 黑色接触线。
- Inverter settings 上方状态窗新增一次性的 `20px` 上浮入场：复用共享 `520ms` modal-content duration 与 spring easing，仅动画状态窗自身 transform。修复直接刷新时动画在页面首帧可见前已经结束的问题：改为应用 `data-ready` 后等待两个 `requestAnimationFrame` 再启动；下层设置窗、页面切换和局部状态更新不受影响，减少动态效果时不启动。
- 设置页底部 `Cancel / Save` 改为同宽并加宽：桌面统一 `100px`，保持共享 36px 高度、8px 间距、居中排列与现有玻璃材质；窄屏继续等分可用宽度。
- 设置页表面材质统一为深色轻阴影：右侧内容母面板、panel、table、effective chain、SOC、gantt、plot、profile list 与 mode card 保留共享 `1px` 中性内描边和 `0 0 4px` 外投影几何，但外投影统一调淡为 `rgba(0,0,0,.35)`；浅色模式继续使用共享轻阴影，专项断言母面板与全部卡片共享调淡后的阴影规则。
- 设置页全量补齐输入可访问名称：数字行使用“行标题 + 单位”，表格使用“行标题 + 列标题 + 单位”，提示绑定 `aria-describedby`。共享 Select 使用“字段名: 当前值”并维护 `aria-expanded`。Info、时间箭头、复制值和日志账户名扩大透明命中区，视觉保持不变。
- 特殊色标准按钮新增共享 warning 变体：Operation Control 的 Power off / Restart 改为橙红 warning，Factory reset 保持 danger。warning / danger 共用轻描边、轻阴影和对应色默认文字；hover / focus 使用同色系饱和叠加层并切换为白色文字，叠加层按共享进入 / 离开时长渐入渐出，不再混黑或直接跳色。
- Inverter settings 建立组件字体语义契约：在 `.inverter-settings-window` 上集中定义 title / meta / row / caption / reading / field 等 `--isw-type-*` 角色，标题、导航、行标题、说明、表头、字段、模式卡与时序内容统一改用角色变量；移除被后续规则完全覆盖的旧分组标题声明。普通设置表头同步统一为 `12/400/16`、`32px` 高，并新增覆盖所有主页面、Grid 子页、门禁、弹层与设置弹窗的 SF Pro、字号和字重运行时审计。
- 修正字段字体角色：Adaptive Select 与数字/百分比/时间输入统一为 `13 / 510 / 18`，不再沿用行标题的 `14 / 510 / 20`；Economic Mode、百分比字段、Mini/Point 数字字段及其他设置页可编辑字段同步生效。
- Inverter settings 新增页面级 `--isw-card-gap:30px`，所有主页面和 Grid 子页的卡片、表格、曲线、模式列表统一引用该值，替代局部 `20px`。Economic Schedule 的标题仍距卡片 `7px`，Overview 卡至第二个标题同步为共享 `30px`。
- Inverter settings 新增独立 `--isw-note-gap:10px`：所有 info 说明到上方卡片的距离统一收紧到 `10px`，并移除 Grid 与 Economic Schedule 的页面级 margin 覆盖；卡片之间保持共享 `30px`。
- Inverter settings 数字编辑框增强状态对比：默认描边、hover 填充 / 描边、focus-within 填充 / 描边 / 中性外环形成三档递进，深浅主题都使用主文字色混合；不再沿用 hover 描边不变的旧规则，也不引入蓝色焦点框。
- 修复数字编辑框深色 hover / focus 阴影被主文字混合色带成白色光晕的问题：接触阴影与主题 Ink 解耦，深浅主题统一使用黑色并独立按 `.2 / .3 / .36` 增强。
- 共享分段控件增强深色选中胶囊：新增 `--wd-segmented-control-indicator-fill`，深色由弱 `36%` 灰填充提升到 `rgba(120,120,128,.56)`，浅色保持原共享 `20%`；滑动几何、动画时长和快速连点续接不变。
- 调整数字编辑框浅色状态：hover 为 `6% / 16%`，focus 为 `12% / 32% / 12%` 外环，浅色阴影独立为默认 `.08`、hover `.14`、focus `.16`，同时解决 hover、选中态与阴影过黑；深色状态保持不变。
- 新增共享 `createBottomScrollGuard()` 并由 `createScrollFeedback({preserveBottomOnShrink:true})` 托管，接入 Inverter settings、Plants 列表 / 详情、Plants Devices 和 Service Ticket 主滚动区。底部内容变短时使用临时缓冲平滑回落；内容增长只更新基线，不触发缓冲。
- 增加共享收缩 / 增长双向回归；设置页完整专项、共享组件专项以及 Plants、Devices、Service Ticket 消费页专项均通过。
- 修复 Frequency-Watt 首个说明贴住页面标题的问题：页面正文首个 `.isw-note` 清除负上边距，实际标题到首内容恢复为 `18px`，与其他 Grid 子页一致，后续说明间距不变。
- Frequency-Watt 页面所有数字输入框统一为标准 `128 × 36px` 并与卡片内容右缘对齐，字段内部数值与单位整体右对齐；输入不再按内容自动收窄，分段选择和开关尺寸不变。
- Inverter settings 新增集中式原型范围校验：所有数字字段带有限 min/max，非法输入保留值并将数值、单位、描边转红且增加淡红底；深浅主题的 hover、focus-within 和输入中状态均保持红色体系，浅色聚焦规则不再覆盖成中性灰。错误提示以 `2px` 紧凑间距贴身显示，Economic Schedule 等表格按实际输入框右缘对齐。错误态会在原行节奏之外增加真实高度：Economic 行使用独立上下缓冲，普通表格行增加 `6px` 上下内距，避免提示文字与下一行挤在一起。修正后立即清除，并通过共享 `280ms` content-grow 动画调整卡片高度。Economic Schedule 百分比与时间错误同步迁移到行内提示。
- 设置页左侧导航顶部渐隐调整为 `24px` 平滑多段曲线，并只在导航滚动后启用、回顶即关闭；消除静止状态下明显的渐变线，同时保持无实体色条和窄屏自动关闭。
- Grid & Protection 锁页门禁接入页面共享交叉淡变：进入、离开与安全码解锁都使用 `260ms` 页面切换 duration/easing；退场先设 `inert`，动画完成后才 `hidden`，快速切换从当前 opacity 续接。新增与 incoming/outgoing page 时间参数一致性的回归断言。
- Economic Schedule 的 24h Overview 时间轴由 `8px` 收细到 `6px`，长度、绿/橙色段、刻度点与图例位置不变。
- Economic Schedule 的 `24h Overview` 卡片最终使用上 `28px`、下 `18px` 内距，左右仍使用 `24px`；覆盖此前上下对称 `18px`。
- `components/popover.js` 新增共享 `menuEndAlign(anchor,radius)`。共享 Select 与 Economic Schedule 行尾 `•••` 菜单统一使用“布局右缘 + 菜单圆角”定位，`•••` 菜单由原先与按钮右缘齐平改为向右偏移 `30px`；新增实际右缘误差断言。
- 共享 `createSelectControl()` 新增 `variant:"adaptive"`，将 Economic Mode 的自适应编辑框视觉正式迁入组件 CSS；Economic、MPPT、Reactive 与 LVRT/HVRT 均改用该变体，移除页面 `.isw-eco-field.isw-eco-select` 双重类和固定宽度/分段分叉。共享单选标记保持 `18px`。
- Inverter settings 的普通命令按钮统一改为共享玻璃按钮：CT `Run check`、Operation Control、Parameter Export 与 Grid Code `Reload …` 使用 `createStandardButton()`；主操作 primary、断电/重启使用 warning 橙红玻璃、恢复出厂使用 danger 红色玻璃、安全次操作 neutral，页面私有 `.isw-inline-button` 已删除。Operation Control 命令按钮统一 `144px` 宽。异步文案只更新 `.wd-control-label` 与 `aria-label`，避免移除 `.wd-glass-material`。
- Operation Log 收口为 Economic Schedule 同源 `12px / 400` 表头与统一 `12px` 行文本；三列调整为 `112px / minmax(0,1fr) / 112px`，把更多宽度留给中间 Change，表头同步跟随。时间改用共享 `createTimeLabel()`，近期显示相对时间、7 天后显示本地绝对时间；操作人显示账户名，hover / focus 的共享 Glass 邮箱浮窗按内容自适应并与账户名居中，邮箱可点击复制并只显示下划线反馈。邮箱浮窗移除内部灰色 burn 阴影，并覆盖通用 Popover 按钮的 hover 背景与圆角，只保留外部轮廓。演示数据扩充为多参数提交，每个参数独立换行，长内容不横向截断。
- Grid Connection 首尾两个窗口卡统一为 `48px` 行高、上下 `6px` 内距，左侧标签改用普通卡片标题主色字体，右侧改用标准 `128px × 36px` 字段并右对齐。设置页全部偏差状态只保留计数与说明，开关、分段、数字及其他控件都不再绘制橙色左侧竖条；新增 Grid Connection 截图与专项断言。
- Reactive Power 与 LVRT/HVRT 的选项字段统一迁移到共享 `createSelectControl()`，并与 Economic Schedule Mode 共用 `.isw-eco-field.isw-eco-select` 自适应触发器；不再使用固定宽度或分段控件。共享菜单单选标记固定 `18px`，选择后关闭并归还焦点，页面只声明业务选项、菜单宽度和业务回调。Reactive 条件区独立数字字段保持 `128 × 36px`，新增三张页面截图与下拉交互回归。
- Reactive Power 的 Q(U)、cos φ(P)、Q(P)、cos φ(U) 点表统一为 `.isw-point-table`：安静 `12/400` 表头、`48px` 行高与 `6px` 上下内距、`13/18` Point 标签、`112 × 36px` 居中字段，并让右侧表头与字段中心对齐。
- 新增共享 `createSelectControl()` 与通用选择样式，统一选择触发器、玻璃菜单浮层、实心/空心选中标记、关闭和焦点归还；Inverter settings MPPT 与 Site details 2 已迁移到该组件。
- Inverter settings Economic Schedule 的 Mode 也迁移到共享 Select，触发器按当前文案自适应宽度，浮层使用共享玻璃菜单并完整显示所有模式名称；空草稿沿用共享 placeholder。
- 共享 Select 菜单右侧空心圆与实心对勾统一缩小到 `18px`。
- 共享 Select 浮层统一按触发器右缘加当前圆角距离定位，Economic Mode、MPPT、Reactive Power 与 Site details 使用同一右侧对齐规则。
- 共享 Select 补齐键盘交互、动态选项 API 和 `default / form / compact / table / adaptive` 变体；独立组件回归覆盖方向键、Home / End、typeahead、禁用项、选择回焦与选项热更新。
- CT Detection 结果行改为 `50px` 高并增加上下间距；Correct 改为共享 success 绿色。Grid & Protection 密码卡改用静态共享玻璃材质和 `30px` 外圆角，安全码格与 Continue 圆角同步收紧。
- MPPT Last scan 与 CT Last check 改用共享 `createTimeLabel()` 渲染设备回传时间，移除硬编码 `today` 文案；重新检查后显示 `Just now`，并保留 `<time datetime>` 与绝对时间 `title`。
- Inverter settings 的 MPPT `Scan interval` 从数字输入改为共享玻璃单选菜单，固定提供 `5 mins / 15 mins / 30 mins / 1 h`，当前值与选择状态同步，选中项使用主题主色的实心对勾、未选项使用空心圆。
- MPPT Scan interval 移除页面私有固定宽度，触发器完全继承共享 Select 的内容宽度、内距、图文间距和箭头尺寸。
- MPPT Scan interval 与 Economic Schedule Mode 统一使用 `.isw-eco-field.isw-eco-select` 和 `.isw-eco-select-value`，消除两套选择框视觉。
- Inverter settings 的纯展示数据行统一为标题字体：左侧只读标签使用次级浅色，右侧展示值保持主文字色；Last scan、Active profile、认证标准寄存器和 profile 变更数共用 `.isw-row--readonly-data`，不再把只读标签误当成设置项主标题。
- Inverter settings 的 Networking Address 表统一为设置卡标题字体与 `46px` 行高；左侧标签使用次级文字色，右侧值使用主文字色。IP、子网掩码、网关和 MAC 右侧值支持 hover/focus 下划线与点击复制，并复用页面级 toast 反馈；复制监听已放入通用页面初始化，避免跨页漏绑。
- Inverter settings 的 Grid & Protection 首次进入 `Grid Code`，随后恢复上次二级页；设置窗口会话内，各主页面与各 Grid 二级页分别记住滚动位置，左侧导航轨也恢复原位置。二级导航保持 `208px`、顶部/左右 `18px`、行内 `12px` 和单行标签，hover / selected 为半圆胶囊。Grid 子页继续使用居中 `560px` 列；档案行 hover 铺满卡片边缘并复用 Running Mode 的 `18px` 对号 / 空心圆。Protection Limits 表头复用 Economic 样式，Setting / Trip time 与字段中心对齐；输入框最宽 `112px`，上下各 `6px` 留白，阶段符号居中并左移 `6px`；开关变化不再产生左侧橙色竖条。专项回归和最终截图已更新。
- Grid & Protection 安全码当前焦点格改用完整共享选中填充与 `1px` 中性描边，移除蓝色 outline；浅色下与空闲格的填充 alpha 对比提升到约 `8%`，输入框尺寸、间距及错误态红色描边保持不变。
- Grid & Protection 门禁 Continue 改用共享蓝色主按钮 `createStandardButton({variant:"primary"})`，复用全站主按钮材质与白色文字；保持门禁原地 `38px` 高度和整行宽度。
- 统一 Inverter settings 的 Effective chain 与 `Command timeout` 行字体：两处现在都使用 SF Pro、`14px / 510 / 18px`、`-0.14px` 字距和主文字色。同步调整 Effective chain 行高为 `36px`、列距为 `14px`、标签列为 `170px`、卡片上下内距为 `12px`，保证 `Battery power capability` 不再截断，并保留最后一行 `16px` 分隔间隔。
- 修复 Inverter settings 左栏切页时右侧内容闪回、跳动和中间空档：旧、新正文与标题改为同步 `260ms` 互补交叉淡变，新页在第一帧开始渐入并位于旧页上方，两页透明度之和保持连续，不再出现先退后进的内容空洞。固定标题层保留不透明度，只动画内部文字标签；旧、新标题 label 共用同一坐标，恢复标题高斯模糊并消除叠字跳动。页面导航现在在同一任务内将新页滚到顶部，旧页则冻结原视口位置后退场，不再先继承旧滚动距离再跳顶。接力动画保持终态，快速连续切页会捕获当前实际透明度并从中续接，不再瞬回全亮。
- 修复共享分段控件连续点击时胶囊回跳：旧实现先 cancel 动画再读取位置，导致指示层瞬回上一端点。现在先捕获当前可见边界并写回，再从该中间位置续接下一段 `600ms` soft-spring；ResizeObserver 在动画期间也保持当前位置续接。新增共享组件和 Inverter settings DI Port 的连续切换回归。
- 修复进入 Grid & Protection 时旧设置页先向右移动：退场旧页节点直接从内容列移出并挂载在 `.isw-body` 的 `inert` 快照层，按切换前 viewport rect 固定 left/top/width；Grid 二级列展开只影响新页布局。同步移除旧页整树深拷贝、重复内容替换分支和过期标题 ghost 清理。标题 ghost 按旧 X 补正，专项覆盖旧页横向/纵向/宽度稳定与新页目标布局。
- Grid 二级导航接入页面统一交叉淡变：进入时从透明与正文同步渐入，离开时使用固定 rect 的 `inert` 快照同步渐出，避免二级栏提前出现或单独消失。
- 修复开关轨道颜色突然跳变：轨道背景改为从当前计算色出发的 `480ms` WAAPI 插值，CSS transition 只保留轮廓/阴影；同值同步不再取消运行中的滑块与轨道动画。
- 修复 Device Features 卡片过窄：移除三个面板误用的 `isw-panel--narrow`，恢复为撑满标准 `640px` 内容列，并补充卡片宽度与页面列一致的回归。
- 补充专项回归，覆盖旧层动画结束后的零透明度、旧层仍挂载、旧标题 ghost 保持透明，以及快速二次切换的透明度连续性；同步 `AGENTS.md`、`DESIGN-SYSTEM.md`、页面 README、`PROJECT-STATUS.md`、`USER-REQUIREMENTS.md` 与 `LESSONS-LEARNED.md`。

## 2026-11-19

- 完成当日动效规则归档（仅文档）：统一共享 switch `600ms` soft-spring / `480ms` 轨道、分段胶囊 `600ms` 与 `0px` 标签偏移、重绘复用同一控件 DOM、同卡条件行 `280ms` 高度生长，以及 Inverter settings 页面透明度接力。页面切换最终在 2026-11-20 收口为同步 `260ms` 互补交叉淡变，当前规则以对应新条目为准。明确废弃旧 `420ms / 380ms` switch、`320ms` 分段 panel motion、`-0.5px` 文字补偿、依赖内容等待动画、替换运动 DOM、方向位移和双页高重叠。同步收口 `AGENTS.md`、`DESIGN-SYSTEM.md`、`docs/COMPONENTS.md`、`docs/PROJECT-MAP.md`、`docs/USER-REQUIREMENTS.md`、`docs/LESSONS-LEARNED.md`、`docs/PROJECT-STATUS.md` 与 `docs/SITE-DETAILS.md`，并清除 `Site details 2` 第四个页签的历史措辞与当前三项导航的冲突。本次归档未修改运行代码、页面视觉或测试。
- 完成当日规则归档：在 `PROJECT-STATUS.md` 建立最高优先级最终总表，并统一 `AGENTS.md`、`DESIGN-SYSTEM.md`、`COMPONENTS.md`、`USER-REQUIREMENTS.md`、`LESSONS-LEARNED.md`、路由规范和设置页 README 中的最终生效规则。
- 修复顶部 toast 未居中：移除共享提示层旧的 `calc(50% + 140px)` 偏移；页面级 toast 使用视口中心，只有真正的局部内容提示才通过 `{centerWithin}` 按目标容器居中。Inverter settings 的保存反馈按页面级 toast 处理。
- 调整 Inverter settings 的 Grid & Protection：二级导航移入右侧主面板并以贯穿高度的 1px 线分隔，门禁保持只覆盖内容列；补齐小锁图标，Continue 改为共享中性玻璃按钮。
- 固定 Grid & Protection 左侧行的尾部箭头方向，进入页面后不再旋转。
- Grid & Protection 二级列默认隐藏并只在安全码通过后出现；提高门禁说明文字对比度，把测试安全码压缩为单行，并删除底部关闭/日志说明。
- 修复 Inverter settings 顶部标题和背景模糊跟随 elastic 回弹一起穿帮的问题：标题移到滚动内容外的固定 `.isw-title-layer`，正文继续使用共享上下越界回弹，普通滚动和两端回弹时标题坐标不再变化。
- 优化 Inverter settings 上下窗的叠层关系：下层设置窗通过非玻璃外壳向上投影克制黑色阴影，表现下层窗口压在状态窗上方；阴影进一步减淡并扩大范围到 `0 -5px 20px -6px`，同时保持两窗共享玻璃材质不变。
- Inverter settings 改为仅由右上 X 关闭：遮罩点击和 Escape 不再退出；存在未保存修改时先显示共享 `Keep Editing` / `Discard Changes` 确认层，丢弃修改后才返回 Devices。
- 修复设置页退场被路由切换截断的问题：X 和无改动关闭都先播放共享 `420ms` Depth Reveal，待 `onClose` 释放后再切回 Devices；新增浅色、未保存确认、保存后退场和遮罩/Escape 不关闭的专项回归。
- Inverter settings 完成独立页面与本地 2026-11-19 功能包迁移：5 组导航、15 个主页面、条件国别二级页、18 个档案、安全门禁、偏差记录、恢复、日志、导出、CT 检测和会话保存均保留。
- 视觉收口为上下两层窗口、`288px` 无分割线透明导航、右侧独立 `.wd-main-panel` 内容区、底部模糊操作层和透明吸顶标题；导航标签使用 `Footnote/Medium 13/510` 并与 trailing 至少留 `4px`，内容区向右/下内缩 `12px`，并以 `2.5%` 黑色叠加层区分内部卡片。
- 修正逆变器设置上下窗口材质观感不一致：撤销上方窄状态窗的本地 `98%` 实心填充，改为与下方窗口完全复用同一套共享 Glass Surface tint、blur 与 optics，消除浅色模式下上层接近纯白的问题。
- 设置页左右两个主滚动区恢复共享 `elastic:true` 越界回弹，左侧新增独立导航内容层；顶部/底部继续滚动时统一使用共享内容位移、滑块收缩、透明回弹面和 `640ms` spring 恢复。
- 修复设置页滚动区域在右侧轨道上滚轮不跟手的问题：非边界状态直接滚动对应视口，仅在上下边界进入共享回弹，并保留 `Ctrl/Cmd + 滚轮` 缩放。
- 设置行左侧文案列改为弹性占满控件之外的可用宽度，行提示移除旧 `330px` 上限，长说明可自然利用右侧留白，同时保持控件宽度和右缘不变。
- 设置卡片统一为 `.wd-main-panel` 材质/阴影和 `--isw-card-inset: 24px`，覆盖面板、表格、生效链、SOC、甘特、曲线、配置列表和模式卡；字号统一到 `14/14 medium`、`Caption1`、`Caption2/Emphasized` 等现有主题档位。
- 设置数字框统一为 `128px × 36px`、`18px` 圆角胶囊，与同行上方分段按钮同宽同右缘；浅色默认透明并透出卡片底色，仅在 hover / focus 时显示浅灰反馈，描边颜色保持不变。参考轻量胶囊改为单层 `1px` 低对比描边；阴影使用短下移加 `1px` 虚化，默认 1px、hover 2px，颜色取当前描边的 `96% + 4%` 黑色，只比描边略深。状态过渡延长到 `380ms`。数字弹性占宽，单位按内容自适应，两者固定间距并在右侧保留安全内距。数字和单位共用字体参数、单位只降色，删除中间竖线。组件内统一移除上下调整按钮，保留直接输入和原步长键盘方向键调整。
- 用户提供的 20 个设置图标以语义文件名归档到 `home-assets/icons/settings/`，通过 `SETTINGS_ICON_FILES` 共享注册；导航与运行模式均默认中性、选中主文字色。
- 修复局部修改导致的内容跳动：不再重建导航或重播页面入场，关闭内容滚动锚定并在 hydrate 后恢复原 `scrollTop`；页面位置与焦点保持，profile 仅刷新二级导航。
- 设置导航收窄到 `288px`，标签使用 `Footnote/Medium 13/510` 并保证与数值尾部净空；页面标题、卡片、info 与说明通道共用 `24px` 内容线。说明重点词改为中性次级色混合；Effective chain 五行统一文字样式，前四行保持 `34px` 行距，最后一行上方增加 `16px` 间隔并将分隔线居中，使分割线上下净距与普通文字行距一致。
- Running Mode 选中卡将浅色底色加深到共享选中色的 `60%`，描边改为 `82% Separators/Non-opaque + 18% Labels/Primary`，左侧选中图标改为主文字色；未选中卡 hover / focus 使用清晰但弱于选中的底色变化，并增加选中描边 68% 的弱中性描边。浅色主题补齐同特异性覆盖，右侧圆环保持不变。标题、摘要、flow、说明统一 `3px` 间距，说明上方不再绘制分隔线；摘要、flow 与说明统一为 `13/400/18` 次级色。右侧 check-circle 与未选圆环同为 `18px`。模式切换继续使用共享 380ms 动效；侧栏完整显示 `Peak Load Shifting`。
- 完整规则已同步 `AGENTS.md`、`DESIGN-SYSTEM.md`、`docs/USER-REQUIREMENTS.md`、`docs/COMPONENTS.md`、`docs/PROJECT-STATUS.md`、`docs/PROJECT-MAP.md`、`docs/ARCHITECTURE.md`、`docs/ROUTING.md`、`docs/LESSONS-LEARNED.md` 与页面 README、SOURCE-MANIFEST。

## 2026-11-18

- Site details 最终入口收口为 `Overview / Devices / Site details`。可见 Site details 使用稳定 `/plants/:id/site-v2`，标签与页面隐藏标题删除数字 `2`；旧 `/plants/:id/site` 仅保留隐藏兼容路由。
- Hero 地图卡增加 `1px var(--wd-separator-nonopaque)` 浅描边且不加投影。圆角只由 `border-radius + overflow:hidden` 裁切，移除会削掉四角描边的 `clip-path`；地图宽度按 Hero padding-box 内容区计算。
- Mapbox 最终使用一张 `dark-v11 / light-v11` 响应，同时渲染清晰底层与 `blur(10px)` 上层；`28deg` 蒙版在 `42%–78%` 从 0 渐进到 10px，模糊层 overscan `10px`。深浅主题各用独立预加载 map bank，以共享 620ms 主题动效交叉淡变。
- 地图入场只在当前文档首次真正显示时播放；同文档切换页签返回立即显示，整页刷新后重新播放。减少动态效果时按共享规则近似即时切换。
- Site details 标题编辑器改为块级 textarea，承托层与输入框同为 44px；查看/编辑态 X、顶部基线和长标题行为一致，不再因 inline line box 上浮或出现额外灰条。
- 本轮同步 `AGENTS.md`、`DESIGN-SYSTEM.md`、`docs/USER-REQUIREMENTS.md`、`docs/SITE-DETAILS.md`、`docs/COMPONENTS.md`、`docs/ARCHITECTURE.md`、`docs/PROJECT-STATUS.md`、`docs/PROJECT-MAP.md`、`docs/ROUTING.md`、`docs/LESSONS-LEARNED.md` 与 Plants README。只归档最终有效规则，旧的第四页签、双层地图、`Site details 2` 命名、整图统一模糊和 `clip-path` 裁边不再作为现行实现。

## 2026-11-10

- 完成规则归档（仅文档）：在 `docs/USER-REQUIREMENTS.md` 建立今日最终规则总表，收口 `.wd-page-content`、`.wd-edit-field`、标准主按钮与危险按钮、真实玻璃 switch、共享滚动、Site details 完整契约，以及当前工作树中的 Devices / Statistics 最终状态；同步修正 Site details 页面规格与组件手册中的旧 select、行高、卡片材质和 API 冲突，并在 `LESSONS-LEARNED.md` 增加对应防回归项。
- Statistics 完成第二轮规则归档（仅文档）：收口 `Day / Month / Year / Total`、年月玻璃选择箭头、`Separate / Combined`、年 Combined 完整逐日数据、Combined 全宽与平滑路径、图表并行入场 `900ms`、History / Combined 浮窗位置、`12 / 13px` 产品字号和移除年图峰值标签。同步清理 F4、1px 分隔线、10/11px 浮窗与 20px 分段内距等旧冲突，并在 `LESSONS-LEARNED.md` 增加小多图入场、SVG 非等比铺满、365/366 日序列、浮窗遮挡和 display-series 平滑五项防回归记录。
- 本次归档不修改运行代码、页面视觉、交互逻辑或测试。

## 2026-11-09

- Statistics 完成 `Day / Month / Year / Total` 多周期：新增共享玻璃周期控件、前后导航、日历月 / 12 月 / 9 年选择浮层和 `statistics-period.js`。月视图比较 F2 / L3 / F3 后使用 F2 Hairline Line 展示四项每日序列；年视图比较 F1 / F2 / F5 后使用 F1 Rung Bars 的月度聚合；Total 组合八项累计指标、带金额的 L3 Savings 和独立 defs 的 L10 Self-powered。四视图常驻并仅显示当前模式，切换时使用共享 panel/chart motion token 与减少动态效果降级；新增 `verify-statistics-periods.cjs` 覆盖提交、导航、浮层生命周期、玻璃读数、Total、reduced motion 与响应式。
- 月、年 Statistics 增加 `Separate / Combined` 玻璃分段开关：Separate 保持四张小多图，Combined 在共享时间轴叠加 Home use、Solar energy、From iStorage、Grid exchange，并用线型、灰阶和橙色区分；月 Combined 为当月逐日，年 Combined 为完整年份每日序列，2026 年共 365 点。Combined 绘图区横向铺满内容列，SVG 几何非等比拉伸，日期轴标签使用独立 HTML 覆盖层；历史折线改为平滑三次贝塞尔路径，全年密集路径额外使用 7 天加权平滑且 tooltip 保持原始值。选择器内年月导航改为共享中性玻璃圆钮。统计图表入场统一改为按图并行、图内从左到右；标记微错峰 `3ms`，四图起始差约 `28ms`、总启动窗口不超过约 `110ms`，共享 chart duration 提高到 `900ms`。滚动首次揭示、周期与布局切换、点击重播共用同一 helper。
- Statistics 图表字号统一提升：玻璃浮窗标签改为 `12px / 16px`、数值 `13px / 17px`；History 轴、Combined 图例与日期轴统一 `12px`；Self-powered 来源名提升到 `11px`，Savings 可见金额提升到 `12px`。年图移除柱顶常驻峰值数字，History 浮窗整体上移，Combined 四项读数改为两列摘要并停在绘图区上方。Self-powered 浮窗通过更紧凑的横向内距与更大的上移距离继续避开扇区和外置标签。
- 新增 Plants `Site details` 本地交互预览与 `/plants/:id/site` 深链接。页面提供基础信息、电价、属主、安装商、图片和访客资料；正文顶部放置玻璃 Edit / Cancel / Save changes，桌面使用两列等宽设置页卡片，卡片无描边无阴影、行分隔低对比，告警使用真实玻璃 switch。编辑态保持卡片和右侧控件几何不变，输入 focus 改为更亮中性填充与浅中性轮廓。保存只保留在当前 Plants 页面会话，未保存修改会阻止静默离开；图片、属主、访客、删除和后端写入保持明确预览边界。新增 `docs/SITE-DETAILS.md`、共享 `createToggleSwitch()` 与 `tests/verify-site-details.cjs`。
- Site details 模块标题提升至 `15px`，移除 Plant ID，数字输入隐藏原生步进器，五个下拉字段改用共享 Glass Surface 选项浮层；Save changes 恢复蓝色主按钮，Danger zone 使用淡红背景。详情视口隐藏原生滚动条，滚动反馈监听内容变化，编辑态不会因第二条滚动条出现而移动卡片。
- Site details 的 Save changes 进一步对齐 Home 日期选择器 Apply：使用相同文本按钮类路径、无额外图标且始终可用，无修改时安全退出编辑。下拉箭头改用通用 `asset-14.svg`，Delete plant 增加轻微红色玻璃底，编辑态所有输入值、单位和下拉当前值统一为 14px。
- 删除 Site details 底部 `Local preview · Changes stay in this browser tab and are not synced.` 提示及其无用样式。
- 新增共享 `.wd-page-content` 与 `--wd-page-content-max:1000px`；Site details 宽屏改为居中有限内容列，两列卡片仍撑满该列，后续非全屏设置/详情页面可直接复用。
- Site details 顶部标题改为电站名，编辑态在原位输入电站名；Basic information 删除重复 Plant name 行，标题行高度保持不变。
- 删除 Site details 标题下方的页面说明文案。
- Site details 标题编辑器改为默认高 `44px`、最宽约 `760px` 的自动增高文本区，超长电站名自然换行并向下生长；短标题进入编辑仍保持标题行整体高度稳定。
- 共享开关轨道直接复用标准玻璃按钮材质；关闭态使用可见的共享中性控制填充，开启态替换为蓝色玻璃，保留白色滑块并避免内部白光过强。
- Delete plant 改为复用 Save changes 的标准玻璃胶囊按钮路径，只把玻璃填充和描边替换为纯红色，文字固定白色。
- 补充 Delete plant 的 hover / focus 红色覆盖，避免共享 primary 按钮样式把危险操作在交互时变成蓝色。
- Plants Overview 将 Energy trend 与 Statistics 上下交换，DOM、桌面网格、2×2 和单列顺序一致。趋势模块保留标题、模式切换、Today 控件和网格线，三条数据折线通过 `is-line-hidden` 全部隐藏；回归新增模块顺序和折线不可见断言。
- Statistics 增加图表内部材质：Self-powered 中性径向底盘加上底环/数据环共享的左上亮、右下暗中性渐变描边，`16px` Savings 轨道渐变与颗粒，Energy 双层顶点辉光，Current state 胶囊颗粒与横向扫光。Current state 去除描边和全部阴影；Savings 左端点提高到 `#a6a6a6`。玻璃浮窗保持原样并位于图表材质层上方。Statistics 外层继续透明无底板，页面下方不增加存档副本；修改前实现备份到 Source 外 `Backups/plants-statistics-pre-material-2026-11-09/`。
- Energy 顶部点半径增大到约 `3.35` 并保持点列安全间距；浅色 Supply 点改为中性深灰 `#73726d`，其辉光降为低透明中性灰，消除发黑和脏边。

## 2026-11-06

- Energy 图例圆复用柱顶数据圆的动态半径，Supply / Demand 文字提高到 `12px / 600`；圆点按字体视觉基线做少量上移并与文字共用垂直中线，两组图例之间至少保留 `6px` 净空。柱顶整数改为直接舍去小数，精确值继续保留在浮窗和 `aria-label`。浮窗改为锚定整组最高柱顶数值并向上留出至少 `5px`，横向回到当前柱组并在模块边界内夹取，不能漂到其他柱组。回归覆盖实际中心误差、图例组间距、截断规则、柱组归属和顶部数值净空。
- Statistics 宽屏改为七列 `窄 / 弹性间隙 / 宽 / 弹性间隙 / 窄 / 弹性间隙 / 宽`：窄内容 `clamp(176px,11.8vw,205px)`、宽内容 `clamp(289px,calc(27.2vw - 119px),720px)`、三条 `minmax(32px,1fr)` 间隙等宽。Energy 从内容区左缘开始，Current state 在右缘结束，首列不再残留居中空白。
- Energy viewBox 裁为 `0 0 228 116`，Self-powered 裁为 `34 0 206 116`，标题与实际内容左缘对齐。回归新增首列贴左、两组成对等宽、三个可见间隙全相等以及超宽屏内容与间隙同步增宽断言。

## 2026-11-05

### Statistics 结构间距

- Savings 按 Figma“统计”画板重绘为响应式胶囊轨道：标题和总额改用 `total: kr 12.48` 的次级文字层，四行标签位于框内，6px 灰轨按真实金额比例伸展，起始圆点与空心/实心末端标记形成新状态语义。固定比例 SVG 改为铺满统计组宽度的 DOM 轨道，保证四列、2×2 与窄屏下右缘和总额对齐。
- Savings 行框描边加粗到 `2px`，标签提高到 `12px / 400`；数据轨道与右端圆点同步放大到 `15px`，左端 `11px` 状态点通过整数定位完整包在轨道内。两端改用内联 SVG circle 消除小圆锯齿，右端描边在 SVG 内部绘制且无阴影；深色轨道与空心内部统一为 `#4d4d4d`、浅色按主题派生，轨道右端平切并藏到端点下方。最短轨道保留 `24px` 宽度，端部净空和最大值右侧留空继续受控。
- Savings 行框描边降到前景色 12% 透明度，hover 不再提亮；Savings 浮窗精简为只显示金额数字，完整标签和金额仍保留在 `aria-label`。
- Savings 浮窗补充回 `kr` 单位，保留仅有金额的简洁表达。
- Energy 宽屏首列收至 `0.9fr`，图例和第一组数据左对齐并保留约 `8px` 内缩；柱下横线删除，双值浮窗固定在柱组上方、保持在模块边界内，并以 `10px` 分类名和两行 `11px` 数值呈现。
- Self-powered 底扇区在深浅主题中进一步减淡，浅色花瓣改用更清楚的三级灰阶；百分比与来源名分别回到 `14px / 10px` 两个层级，完整扇区可 hover，浮窗仅显示 kWh 并跟随鼠标。
- Savings 深色主题左端点从 `#6b6b6b` 提亮到 `#7d7d7d`，保持与轨道的层级差并提高背景辨识度。
- Statistics 标题行不再紧贴内容区，两者固定保留 `20px`；顶部标题行与下方内容带采用统一内部网格，取消原先按块级自然流排布造成的零间距。
- 统计模块顶部分隔线到标题、内容带底部到 Energy trend 顶部分隔线都保留 `22px` 净空；内容带四组统一填满可用高度，图表容器与各自组底对齐。
- `901–1450px` 的 2×2 内容改为伸缩行，不再使用固定 `139px` 组高；`≤900px` 继续回退为两列、`≤560px` 单列，并保持标题到内容 `20px`、内容底到趋势模块 `20px`。
- 四个统计组标题统一从主文字色降到 `Labels/Secondary`，比 `Statistics` 总标题淡一档；字号、字重、布局和 Savings 总额均不变。
- Savings 行标签提高到 `12px`；灰色底轨与白色值线、端点统一到同一 Y 中心，四行 visual pitch 增至 `28` 个 viewBox 单位，提升可读性和纵向呼吸感。
- Savings 总额不再按标题行最右缘排布，改为与图表轨道共同的右端点精确对齐；窄桌面 2×2 下若 hover 浮签会压住总额，浮签自动翻到对应线条下方。
- Savings 灰色底轨线宽从 `1.4px` 提升到与白色值线一致的 `2.2px`，透明度从 `.7` 降至 `.45`，保持同粗细但更轻的视觉层级。
- Self-powered 按用户提供的 Lupi F4 Tick Donut 参考重绘：沿用 `templates/basics-gallery.html` 的 B4 骨架，100 个刻度、每 10% 内圈点、外圈来源标签与虚线引导均保留；移除环上图标，来源按占比降序着色。最终表盘半径增至 `44`、使用 `270×116` 画布使外缘贴近内容区上下边缘；圆心文字全部删除，来源标签改为句首大写并与 Savings 行标签统一为 `12px / 600`。
- Current state 从 F1 Rung Bars 改为无图表的状态列表：四行分别显示 Battery / Grid / Home / Solar 和常驻 kW。胶囊使用黑白灰四档，最亮一档位于顶部并向下逐级变深；框内状态与功率使用 `12px / 400` 白字，列表顶部增加 `8px` 留白并与左侧统计首行中心对齐，移除图表 hover 读数。
- Energy 按 F6 Paired Rungs 重绘为四个点阵分组：Grid、Storage 各含 Supply / Demand 双列，Solar 仅 Supply，Site 仅 Demand。每个点代表 1 kWh，Supply 为前景白、Demand 为共享橙色；顶部显示四舍五入整数，底部标签和图例改为句首大写。
- Energy 分类、数值和顶部图例提升到清楚可读的小字档位；画布改为与内容区同高的 `270×116`，取消上下 letterbox，并把点阵纵向步距和点径重新配平，确保圆点不重叠、竖向数据条更高。
- Self-powered 将外圈文字和百分比替换为放大的太阳、电池、电网图标，移除图标外圈和描边；来源使用三级黑白灰，刻度长度采用确定性随机噪声。每个来源 hover / focus 时以共享缓动显示略微加粗、延长的高亮覆盖层，中心玻璃浮窗显示来源名称、百分比与 kWh，并与刻度保持不重叠。
- Self-powered 最终按参考图重作为径向花瓣扇区：每项先铺浅色全长底扇区，再叠加按绝对百分比改变半径的数据扇区，最大值也不会自动占满；两层均使用无描边的圆角路径，并通过内外同宽的 `5` 单位空隙分隔。来源名和百分比放在底盘靠外位置并使用反差文字，中心留空；hover / focus 只让对应花瓣小幅外扩，侧边玻璃浮窗显示来源、百分比和 kWh。结构采用 L10 Radial Patchwork 的扇区语法，替代此前的 Tick Donut / 外圈图标版本。
- Self-powered 底扇区降低深度：深色主题提高到前景色 28% 的浅灰，浅色主题使用 12% 的浅灰，避免底盘与页面背景混成过深的一整块。
- Self-powered 引导线改为清晰可见的三节点折线：先按扇区外缘斜向引出，再转到标签高度并使用水平尾段指向文字；标签继续全部外置并与扇区保持间距。

### Plants Overview 信息层级精修

- Energy trend 的三条横向网格线由 `1px` 收至 `0.6px`，使用非缩放描边，颜色与透明度保持不变；趋势曲线和 `2px` 模块分隔线不改。
- 主视觉预留区彻底清空可见表面：删除画布与 Energy flow 的两层径向 / 线性渐变，并移除空舞台自身的背景、边框、圆角与阴影；区域只保留透明布局占位，Operations 高度和 Statistics 起始位置不变。
- Statistics 的 hover / focus 读数统一挂载共享静态 Glass Surface（`.wd-glass--surface`），不再使用图表局部半透明底；读数根据当前行真实线条位置动态上移，Savings 采用单行标签 + 金额，左缘与线条起点对齐并保持 `6px` 间距，不覆盖线条、标题或右侧总额。文字放进独立内容层，避免切换读数时误删玻璃材质。
- Savings 行标签改为句首大写、11px 字号，增加 `1px` 光学下移后与 lollipop 水平线中心对齐；四行 pitch 从 `23` 增至 `26` 个 viewBox 单位，在 1519px 视口实测约 `23px`，行底轨提高到 1.4px、70% 可见度。
- Savings 的 L3 Barcode Lollipop 改为每条收益独立浅色底轨，移除整块纵向网格；最长条目使用实心端点，其他条目使用空心端点，四个端点统一放大。
- Statistics 接入 `lieflat-charts`：完成 Lupi Editorial 与 Basics 候选审计后，分别采用 F6 Paired Rungs、L3 Barcode Lollipop 横置版、F4 Tick Donut、F1 Rung Bars；淘汰 L2、L14 与 F12，未使用 Glance。新增 `statistics-charts.js`，全组改为黑白灰 Mono；梯档、lollipop 与刻度加粗，Energy/Savings/Self-powered 数值默认隐藏并在 hover / focus 时显示，Current state 默认保留文字状态与 kW。
- Statistics 四组改为严格等宽，使用统一 `20px` 标题行和正文起点；宽屏四列，`901–1450px` 改为 2×2 组网格。Energy 用 `3×2` 方向化指标表达购售电与充放关系，Savings 使用总额、四行来源收益和比例条，Self-powered 同时显示 kWh 与来源百分比，Current state 将状态与功率合并为语义胶囊。Self-powered 分项电量暂由本地家庭用电量与来源占比派生。
- 保留 Energy flow 空舞台，作为后续内容预留区，不提前填充设备节点或示意数据。
- 站点上下文拆为 System status 与 Site environment 两组；宽屏左右分布，`901–1450px` 两行两列，窄屏顺序展开。
- Statistics 统一 12px 标签和 15px 数值；Savings 改为总额加 8px 比例条和来源列表，Self-powered 环图增加中心百分比，BMS / Heater 单行摘要压缩到 136px 并居中。
- 宽屏设备轨与运维栏调整为 `152px / 284px`，列距 `20px`；Operations 三卡统一标题行与正文区，增加 Fault code 胶囊、Ticket 行 hover 和带状态点的 LIVE。
- Energy trend 建立 2.4px 主线与 1.5px 比较线层级，并使用非缩放描边；浅色 Overview 内容辅助文字在页面范围内提高可读性。

### Energy trend 切换精修

- 模式开关 hover 移除第二层圆角背景，只保留文字提亮与整体缩放。
- 分段选项改为 flex 水平、垂直居中，并对标签做 `translateY(-0.5px)` 字形光学校正，消除实际墨迹相对胶囊中心偏低的问题。选中胶囊移除内描边，上下各内缩 `4px`，左右铺满当前选项以消除相邻项之间的额外空隙；外框左右保留 `4px` 内距。占位标签改为 `All / Default / Battery / Frequency`，选项按文字内容自适应宽度，左右内距 `18px`、相邻项间距 `0px`，指示层按实际选项位置和完整宽度平滑移动。**该条为历史中间态，文字补偿已由 2026-11-19 的 `0px` 最终规则覆盖。**
- 移除 Plants 专属分段开关类及两处页面级宽度覆盖；默认尺寸、间距、圆角、字形校正和响应式最大宽度统一收回共享组件 CSS 变量。
- 趋势切换抽为共享 `createSegmentedControl()`，补齐键盘方向键、禁用项跳过、ResizeObserver、快速连续点击动画续接和销毁清理；页面只保留选项及业务回调。
- 保留两个占位项和独立 `Today` 周期按钮，日期浮窗继续复用 Home。
- Statistics 与 Energy trend 只在各自顶部保留一条 `1px` 横向分隔，移除四周描边、圆角外框、底部线和实底；四边内距统一为 `16px`，趋势内容改为 grid 正常流，窄屏分段控件在组件内自动收紧内距。
- 移除 `Energy flow` 标题，仅保留右上角 `LIVE` 与空容器；移除 Energy trend 图例、纵轴刻度和底部时间范围文字，曲线与模式切换继续保持联动。
- Operations rail 改为三卡等高均分并直接复用 `.wd-discussion-card`；Fault 移除 `Clear`，System Log 移除内部终端框，Service Tickets 的 36px 玻璃加号移动到标题行。
- 三卡可在当前工作区标签内进入 `/plants/:id/faults`、`/logs`、`/tickets` 占位页；面包屑增加第三层，URL 支持刷新、历史与 `device` 参数。
- Operations rail 上移并与上下文条同顶；三卡文字提升到 `12–14px`，Ticket 加号修正为正圆。
- 多级面包屑取消父级负左边距，电站名与 Overview 对齐、hover 胶囊不再覆盖箭头，收藏按钮在子页继续显示。
- Operations 三卡标题行统一 `36px`、标题上/左内距 `12px`、标题与内容间距 `20px`；Ticket 正圆加号固定在右上 `6px` 内距。
- Operations 三卡左右内距由 `12px` 增至 `16px`，上下 `12px` 与其余几何保持不变。
- 电站子页隐藏 section tabs，空白占位改为完整正文视口居中；父级面包屑保留左右对称 hover 内距，收藏以负外边距紧贴电站名且不覆盖箭头。
- Operations 三卡标题回调为 `13px / 590`，正文与日志字号保持不变。
- 删除 Energy flow 标题 / LIVE 行，让空舞台铺满；Plant context 移除背景与圆角，仅保留四项信息。
- Operations 标题改为 sentence case；移除空 Ticket 的 `None`；无故障与空工单状态居中；日志改为可换行、无省略号的等宽代码排版。
- no-fault 组保留原图标+文案排列并整体上移 `6px`，Ticket 空态同步上移 `6px`。
- System Log 改为无固定列宽的连续代码行，长消息从下一行最左侧续排并保留三级颜色；增加占位行与共享内部滚动。
- 下半区行间距增至 `16px`，Statistics 上下内距增至 `20px`，趋势图底部内距归零；模块分隔线改为 `2px`，折线扩展至约 94% 图表高度。

## 2026-11-04

### Plants Overview 详情首版

- `/plants/:id` 从占位升级为 Living Field 连续画布，默认显示设备第一项；多设备可切换并同步 `?device=`，单设备自动隐藏切换轨。
- 页签改为导航下方胶囊并复用 Service Ticket 的共享 `.wd-scope-button`：36px 高，未选中为无描边实体填充，选中使用共享内描边；标签行复用 Service 工具栏的上 `16px` / 下 `14px` 留白；移除标签组底线。详情左右内距 32px，统计、趋势图和图例横跨整行，画布填满可用高度。
- 三个范围页签统一 hover 状态；`Devices / Site details` 保持禁用、不可跳转，但同样提供共享颜色反馈。
- 范围页签补齐整体缩放：hover / focus `1.045`、按压 `1.09`；Plants 禁用页签也使用同样视觉，但移除通用禁用态的透明度覆盖，静止文字与 Ticket 未选中项一致。
- 新增横向站点状态、动态设备统计和 Power / Energy 趋势；逆变器默认显示 `Statistics / Today` 天视图，集中展示 Energy、Savings、Self-powered、Current state。站点状态恢复运行状态、通信、天气、地点与本地时间四项，并在窄桌面使用两行两列。`Energy flow` 当前按批注只保留标题与空容器，内部设备、节点、连线、读数和圆环全部移除，后续重新设计后再接入。右侧明确分为 Fault & Warning、System Log、Service Tickets，告警直接显示设备上下文和错误码，日志恢复精确时钟与可读事件列，工单标题最多两行。
- 详情材质按交互语义收口：玻璃只用于可操作控件，Power / Energy 与 New ticket 使用共享玻璃按钮；状态条、统计面板和 Operations 内容卡使用普通实体表面。右侧 Fault & Warning、System Log、Service Tickets 拆成三张独立卡片；移除 Energy flow、运维分组、统计列和趋势区之间不必要的边框，使用留白与分组标签建立层级。设备轨、主列和运维栏改为 `160px / flex / 272px`，统计与趋势横跨整行；移动端改为单列 Flex 流，修复内容重叠和裁切。
- `Energy trend` 改为 36px 玻璃分段开关，增加两个占位选项验证滑动效果；整体与选项均有 hover 放大和光效。`Today` 拆回独立周期按钮，复用 Home 的日期选择器、预设、Apply 和玻璃样式。
- 页头收藏按钮与标题间距收紧为 `4px`，图标下移 `0.5px` 做光学居中；收藏不使用玻璃底缘。外层按钮保持静止，只让内部图标围绕中心放大：hover / focus `1.28`、按压 `1.38`，修复缩放时向右漂移的观感。
- 收藏复用 Plants 列表存储；关联工单可打开已有 Service Ticket；Devices 与 Site details 保持禁用。新增 `verify-plant-detail-overview.cjs`。

### Plants 状态图标恢复

- 修复 Plants Status 列中 Normal / Attention 图标消失的问题；两者重新显示为绿色勾选和红色警示，Unbound 的灰色符号保持正常。
- 原因是共享 `createMaskedIcon()` 迁移后漏挂 `.plants-icon` 基础绘制类；已补齐并增加实际遮罩、语义背景色和 14×14 尺寸断言。

## 2026-10-30

### Plants 深色筛选条与表头

- 深色已应用筛选条改用 `Backgrounds/Tertiary Elevated` 的 `#3A3A3C`，解决左侧与斜向渐变面板融为一体、右侧才有边界的问题；浅色纯白条带不变。
- 表头拆为数据滚动区外的独立同步表格：表头列宽和横向位置实时匹配表体，深色背景透明、滚动行不会再进入表头，移除实色矩形与 `backdrop-filter` 模糊带；浅色表头继续使用主面板底色。
- 回归同时断言深色筛选条计算色、表头透明且无背景模糊，并保留浅色条带白底和表头同面板色的既有断言。

### 共享头像缩写尺寸分档

- 24px Service Ticket 卡片作者头像的缩写从 11px 收紧到 `9px / 10px`。
- `createAvatar()` 现在按直径统一选择 `compact / small / regular` 档位：22–24px 为 9/10，25–32px 为 11/13，33px+ 保持 14px。
- 移除 Properties 作者头像的页面级字号覆盖；28px 评论头像和 36px 账户头像尺寸、字号、描边、阴影及 0.5px 光学下移均保持不变。

### Service Ticket 浅色 hover 点阵恢复

- 修复浅色卡片白色点阵与 `#EDEDED` 表面对比不足、且边缘继续淡出后底部几乎不可见的问题。
- PixelCard 增加独立深色与浅色 palette；Service Ticket 深色继续使用白色点阵，浅色改用共享 `Labels/Secondary` 的 `rgb(60,60,60)` 深色 ink。
- 点间距、展开时长、默认透明、离开清理和 FlipCard/编号扫光逻辑均未改变；回归新增浅色 ink 颜色与卡片下半区 alpha 断言。

### 项目整合与标准入口

- 以当前未提交工作树为基线建立 Source 外部完整快照，并记录 SHA-256 与恢复路径。
- 新增项目总索引 `docs/PROJECT-MAP.md`，统一新对话阅读顺序、路由边界、标准选择、记录职责、工作流和验收入口；详细视觉参数继续只由 `DESIGN-SYSTEM.md` 维护。
- 新增共享语义文本与时间节点工厂，扩展标准按钮和遮罩图标工厂；Plants、Service Ticket 与日期选择器改用同一实现，删除页面内重复 DOM 逻辑。
- 移除日期按钮旧兼容类、停用的 popover/toast token、无引用提及工具与无用状态字段。
- 本轮不改变页面视觉、布局、路由与交互，验收结果见 `docs/PROJECT-STATUS.md`。
- 验证：77 个 JavaScript 文件与 76 个运行 JS/CSS 文件检查通过，完整 18 个浏览器套件通过；125 个运行资产 0 缺失 / 0 闲置；生产构建 213 个文件 / 1.65 MB；连续同步生成结果稳定。
- 清理 1393 个可再生的探针截图、测试输出、旧 `output/` 和本地 `dist/` 文件（约 161.97 MB）；正式源码、固定基线与设计来源保留，整理前快照覆盖全部被清理内容。

### 浅色主题中性灰层级

- Service Ticket 一级回复卡内的 `Leave a reply…` 编辑器只在 hover / focus 时点亮占位文字，左侧头像保持默认填充、缩写色、描边与阴影。
- 新增共享时间格式化模块：7 天内按秒、分钟、小时、天显示相对时间，达到 7 天后回落到本地 `YYYY/MM/DD HH:mm`；Plants、Service Ticket 卡片、评论和 Properties 全部改用该规则，原始时间仍用于排序并保留为 `title` / `<time datetime>`。
- Service Ticket 详情 Properties 将票号作为属性列表第一项，`Ticket ID` 标签在上、票号胶囊在下；列表卡片和属性栏共用 `ticketNumberPill()` / `.service-card-number`，属性栏只把高度与内距收紧到 `20px / 7px`，未发布草稿不显示占位编号。
- 新增共享 `createPageHeaderAction()` / `.wd-page-action`。Plants `New plant` 与 Service Ticket `New ticket` 改为 28px 轻量文字动作，默认透明无玻璃，hover / focus 仅显示浅灰胶囊；36px 标准按钮体系保持不变。
- 共享搜索字段的放大镜默认色由 `Labels/Primary` 改为 `Labels/Secondary`，hover / focus-within 再转 Primary；Plants 继续直接使用 `createSearchField()`，没有页面私有图标覆盖。
- Plants 顶部完成层级收口：已应用筛选条使用 `Backgrounds/Tertiary` 实底，浅色为纯白；固定表头与浅色主面板同色，工具栏和表格主体透明。搜索字段提高到表头之上绘制，避免后续表面覆盖玻璃投影而产生浅边。
- 浅色运行 token 去掉中性表面、文字、填充和分隔线中的冷蓝色偏；页面画布最终为 `#EDEDED`，右侧共享工作区面板为比参考工具右区略深的 `#F7F7F7` 平面灰，不再使用纯白到浅灰的渐变。
- Home 的 Period statistics 统计卡与下方业务卡仅在浅色主题使用纯白底；上方玻璃状态卡保持中性玻璃。深色主题全部保持原样。
- 浅色工作区面板隐藏内外描边；双层接触阴影最终收紧到 `2px / 4px` 并略加深为 `.035 / .05`，保留 10px 连续曲率。深色内描边与阴影不变；玻璃普通层与浮层 tint 分别改为中性 `rgba(238,238,238,.74)` / `rgba(234,234,234,.44)`。
- 新增共享 `animateContentHeight()` 与 `--wd-motion-content-grow` / `--wd-ease-content-grow`（`280ms`）。Service Ticket 回复框和工单正文随内容生长，连续输入从当前可见高度继续；首次渲染与减少动态效果立即落位。
- Service Ticket 超长回复输入接入共享非弹性滚动反馈，隐藏原生滚动条并显示 `10px` 轨道；独立回复框和楼内编辑器均由滚轮优先滚动文本，到边界后才交还外层页面。
- Service Ticket 标题编辑由单行 `input` 改为自动增高 `textarea`：超过 `760px` 内容宽后自然换行并向下生长，无横向裁切或内部滚动；Enter 不插入换行，粘贴换行归一为空格。展示标题复用相同宽度与换行规则。
- Service Ticket `POSTER` / `YOU` 徽标改为实底白字：`POSTER` 使用共享黄色 Accent，`YOU` 使用共享蓝色 Accent；深浅主题下文字均固定为白色，徽标尺寸和字体行盒不变。
- Service Ticket Properties 的 22px 作者头像缩写由 11px 收紧为 `9px / 10px`，头像尺寸与共享光学居中不变；评论回复的 28px 头像未调整。
- 共享滚动反馈新增 `--wd-scroll-feedback-thumb-color` / `--wd-scroll-feedback-thumb-hover-color`。Service Ticket 超长回复输入改用全局滚动条颜色，修复浅色主题下内部轨道明显深于页面主滚动条的问题。

## 2026-10-29

### Service Ticket 本地交互预览

- 修复浅色主题实心蓝主按钮 hover 时文字变黑的问题：共享 `control-states.css` 为主按钮保留蓝底白字覆盖，Publish / Apply / Save 等所有主按钮在默认、hover 和键盘 focus 下保持一致。
- Service Ticket 回复输入升级为 `contenteditable` 段落输入：继续使用 SF Pro / `Subheadline/Regular` 的 15px / 400 / 20px / -0.23px，Enter 创建段落、Shift + Enter 创建段内换行，段落额外 `6px` 上距；输入态和发送后的正文共用相同段落间距，不再把段间距等同于行距。
- 回复输入拦截富文本粘贴，只读取并清洗 `text/plain` 后重建普通段落与段内换行；来源 HTML 的颜色、字体、字重、字号、链接和布局不会进入编辑器。
- 浅色模式 Service Ticket 仅在列表卡片、空态和详情内容区提升次要文字可读性：Secondary / Tertiary 为约 70% / 55% 主文字黑；页头、工具栏和共享搜索框保持全局 token，不再继承内容区的加深值。`Reply to this thread…` 默认提示使用约 45% 主文字黑，全局 token 与深色主题不变。
- 共享 36px 圆钮 hover / focus 时让内部图标与玻璃外壳同时放大：图标 hover `1.06`、按下 `1.12`，发布箭头实测视觉宽度由 16px 增至约 18.42px，布局盒仍为 16px。Service Ticket 的附件、取消、发送和三点圆钮同步生效。
- 新增 `/service` 工单卡片列表与 `/service/:ticketId` 可刷新详情；Ongoing / Closed 混排为桌面 3–4 列轻量窄卡，列表通过共享 `createPageHeader()` 复用 Plants 页头与中性玻璃 New ticket。工具栏最左为状态筛选，短竖线后为 All / Mentioned me / Created by me，搜索靠右；卡片使用等宽编号胶囊、右上状态和纵向信息层级。
- `New ticket` 在新工作区标签打开 `/service/new`，直接进入详情同构编辑态并聚焦标题；发布后当前标签原地切换为稳定工单详情，取消则关闭新标签回到来源列表。已有工单的标题/正文编辑与回复创建/编辑仍在最终展示位置原位切换，不使用弹窗。
- `New ticket` 改为与详情一致的双栏：标题、正文、附件和右对齐操作保留在左列，右侧新增同构 Properties，展示 Status / Plant / Author / Created / Last activity / Replies；Plant 改为 Properties 内的搜索选择浮窗，复用 Plants 公司筛选二级浮窗的 288px 内胆、玻璃搜索、行样式、选中标记和共享滚动反馈。
- 详情采用正文与 Activity 在左、Properties 在右的布局；正文收紧为 15px 常规字重，Activity 改为留白更充足的细分隔线，附件缩为无大小信息的短标签；支持一层楼中楼、Oldest / Newest、POSTER / YOU、关闭与重开、返回来源列表和完整最近访问路径。
- 支持访问范围内的提及候选和本地附件预览；所有写入只保留在当前页面会话，未声明真实上传、权限、持久化或通知。
- 新增共享 `components/page-header.js` / `.css`，Plants 与 Service Ticket 通过同一个 `createPageHeader()` 生成标题行、动作区与全宽分隔线，位置和控件尺寸一致。
- 新增 `components/pixel-card.js` 原生 Canvas 适配层。Service Ticket 卡片默认保持平面、无描边、无重投影和无静态点阵；只有指针 hover 时按附件参数从指针位置展开低透明度像素与微光，离开后淡出并清理。卡片编号改为低对比中性胶囊，摘要分隔线改为双主题可见的 `Separators/Non-opaque`，头像缩写改为 11px / 400 并收紧与姓名的间距。
- 新增 `components/flip-card.js` 原生交互适配层。Service Ticket 卡片增加指针倾斜、1.03 hover 抬升、跟随反光和拖动回弹，采用 `tiltMax 12 / glareOpacity .22 / perspective 1100 / stiffness 170 / damping 20`；不增加描边或重投影，点击仍打开工单，拖动不会误触，减少动态效果时保持静态。
- `--wd-card-hover-shadow` 暂作为后续显式启用的共享 token 保留；Service Ticket 当前 hover 背景高亮和阴影均关闭，只保留像素纹理、倾斜与反光。列表滚动视口仍为左侧和顶部预留 hover 缩放空间，卡片内容线与右侧对位保持不变。
- 工单编号胶囊新增一次性的斜向扫光：每次指针进入只播放一轮，从左上向右下经过，使用共享 `680ms` 时长与 sheen 缓动，结束透明且不循环。
- Service Ticket Properties 改用与一级讨论卡相同的主题表面，顶部与工单标题对齐并从滚动第一帧保持固定；详情操作入口移入工单标题行，使用 36px 中性玻璃圆钮与居中的 18px `asset-70.svg` 三点图标，右缘与主内容列对齐。范围按钮接入共享 `.wd-press-scale` 的 hover / press / release 深度反馈。
- Breadcrumb 分隔箭头改为左右各 8px 视觉间距：列表 gap 归零，由父级右内距和当前项左内距对齐。
- Breadcrumb 箭头首帧改用 `masks/asset-14.svg` 不透明面具，并统一为父级同样的 Labels/Secondary 灰色，消除刷新时先暗后亮的中间态。
- Service Ticket 范围按钮选中态提升为中性 Fills/Primary；184px 卡片保持高度不变，标题上距增至 18px，Footer 与分隔线上下间距各收紧 2px，底部内距收到 16px。
- `All / Mentioned me / Created by me` 统一为 36px 高，与左侧 `All status` 对齐。
- 回复编辑器按 Linear 参考收口：Activity 顶部独立空态约 100px，移除姓名标题行，改用单行起步、最高 180px 的自动增长输入框；右下仅保留 36px 玻璃回形针与发送圆钮，空内容禁用、有正文或附件后切换为共享主按钮。一级讨论卡内回复区使用 28px 头像和透明内容列，不再额外铺高亮背景。
- 讨论卡内部分隔线基于 `Separators/Non-opaque` 再降低透明度；Status 属性行移除额外底部空白；楼内回复占位头像改为 28px，占位文字与评论正文共用同一条左缘。
- 工单详情内容区顶部留白由 24px 增至 72px，扩大标题与共享页头之间的呼吸空间；列表和共享页头保持不变。
- Properties 的 Status 行移除底部细分隔线，让状态与后续属性只通过间距分层。
- 顶部评论输入框改为持续展示的独立草稿，不再因打开楼内回复或编辑回复而消失；评论草稿与楼内草稿分离，切换编辑状态时不会丢失。新增共享 `wd-discussion-card` 表面，并在顶部评论框、全部一级回复卡和 Properties 中统一使用：18px 连续曲率圆角、1px 内描边和贴边高浓度、外侧快速衰减的零位移双层阴影。占位文字 / 编辑正文继续统一绑定 `Subheadline/Regular`。
- 浅色主题下 Service Ticket 顶部独立回复编辑器、全部一级回复卡与右侧 Properties 统一改为纯白 `Backgrounds/Primary` 平面，移除共享 `wd-discussion-card` 的 1px 内描边和全部外侧投影；18px 连续曲率保持不变。深色主题继续保留原共享表面，真实 Chrome 计算样式和截图已验证。
- Service Ticket 回复内部垂直间距连续收紧：头像行到正文 `8px → 6px → 4px → 0px`，楼中楼组间 `16px → 14px → 12px`，楼中楼内部上下 `14px → 12px → 10px`；回复入口与内联编辑器行高 `58px → 53px → 49px`、外距 `12px → 10px → 8px`、上下内距最终 `10px`，头像实际上下留白 `11px / 10px`。展示态和编辑态共用同一组值，操作按钮仍保持整行垂直居中。
- placeholder 的颜色过渡纳入共享 `motion.css`，进入 / 离开分别继承 `240 / 360ms`；楼内回复文字按实际行盒中心重新校准到 28px 头像中心。
- Service Ticket 评论区按“正文分割线 → 常驻回复框 → Activity 标题与排序 → 回复卡列表”重排；排序按钮新增向下箭头，复用 `asset-14.svg` 旋转 90°。
- 一级回复卡中的 `Reply to this thread…` 入口移除卡片底部额外内距，入口行 58px、上下各约 15px；展开楼内编辑器时保持同样比例。
- 评论区排序按钮改为与 Activity 标题底部对齐，并在排序文字与向下箭头之间增加 6px 间距。
- 面包屑父级链接的 hover / focus 背景由 6px 矩形圆角改为完整胶囊，文字、箭头和路径间距保持不变。
- 回复楼层移除独立 `Reply` 操作，自己的回复改为 hover 时渐显的 36px 三点玻璃圆钮；共享菜单只含 `Edit / Delete`，编辑原位执行，删除弹窗确认，指针离开后渐隐。楼内编辑文字同步上移 1px 做光学居中。
- 回复操作的发布图标改为独立 16px 向上箭头，不再旋转 14px 导航箭头；原位编辑的 X 取消图标由 14px 收紧到 10px，两个 36px 玻璃圆钮因此具有接近的笔画厚度与视觉体量。顶部回复框、楼内新建回复和原位编辑全部同步复用该发布图标。
- 共享 `wd-menu` 增加无标题规则：`mountMenu()` 自动添加 `.wd-menu--no-heading`，使菜单顶部与底部内距均为 10px。
- 正文与评论区之间的分割线上下留白翻倍：上方 84px、下方到回复框 40px。
- Service Ticket 原位编辑回复时保留作者、角色徽标、时间和卡片底部回复入口，只替换正文区域，卡片不再收缩；排序文字与箭头作为同一视觉组同步下移。
- Service Ticket 自己的回复三点操作容器接入共享 `.wd-hover-reveal-host` / `.wd-hover-reveal`：透明度进入 `240ms`、离开 `360ms`，修复按钮子节点已有共享动效但父容器仍瞬间显隐的问题。
- Service Ticket 本人回复原位编辑改为稳定几何：作者行固定 `36px`，正文与单行编辑器共用 `20px` 行盒，进入编辑时卡片高度、内容位置、底部分隔线和回复入口不再跳动。
- Ticket actions 菜单移除可见标题，仅保留 `aria-label="Ticket actions"` 语义，并自动采用共享无标题菜单的上下各 `10px` 内距。
- 评论区排序按钮保持文字位置不变，改为文字、向下箭头和 hover 背景共用同一垂直中心线。
- 共享头像将缩写放入 `.wd-avatar-label` 并下移 `0.5px`，修正字体基线造成的上浮；头像尺寸、描边、阴影和布局不变。
- 回复原位编辑在附件与发送之间增加 36px 中性玻璃 Cancel 圆钮；点击丢弃草稿并恢复原回复，三按钮共用同一中心线且不改变卡片几何。
- Service Ticket `POSTER / YOU` 徽标文字缩小为 `10px / 12px` 行盒，徽标高度及作者行布局保持不变。
- Service Ticket Properties 改用与一级讨论卡相同的主题表面；吸顶偏移按正文顶部初始位置动态计算，详情滚动时从第一帧即保持固定。
- 共享 `page-header` 改为面包屑单一路径，不再保留单独页面标题分支；Plants、Service Ticket 列表和详情都固定为 40px 高并使用同一垂直中心，页面顶部空档由 12px 收到 8px。单级和多级目录均使用 14px / 510，分隔由 `>` 文本改为复用顶栏 `asset-14.svg` 前进箭头，父级 hover / focus 改为 6px 圆角浅灰底，移除文字下划线。
- 新增 `verify-service-ticket.cjs` 并接入 `npm test`，覆盖卡片等高、筛选、原位新建、提及、附件、详情排序、回复/编辑、关闭状态、响应式截图与错误监控。
- 当前结果：72 个 JavaScript 文件通过静态检查；完整 `npm test` 16 个套件通过；`build:site:public` 输出 209 个文件 / 1.6 MB；124 个运行资产全部可达。

### Plants 筛选、可视性、详情与反馈

- 筛选重构为 Company / Device / Connection / Running status 四组，主面板为 `260px`，Company 条件浮窗为 `288px`，其余条件浮窗统一为 `208px` 且单行显示；二级浮窗首个选项与对应一级类目行对齐，加号入口从自身下方打开并在条件更新时保持位置。
- Company 支持玻璃搜索框、15 节点多级树和三态复选；筛选条使用设计稿语义色，唯一 `Clear` 固定右侧，最终条件短 chip、加号与 `7px` 状态点已统一。
- 列可视性改用 Eye / Eye Closed；刷新会清空筛选、恢复默认列显隐和 `Last update` 降序排序，同时保留搜索与收藏。
- 列表行在新标签打开详情，`Back to Plants` 关闭详情标签并恢复来源列表。未关联设备的电站以 `?` 作为列表名、标签名和详情主标题，整行仍可进入详情；`?` 提示说明设备尚未关联电站并引导继续 setup。
- 共享 toast 移至页面顶部并与标题中心对齐，增加轻微下落淡入 / 上浮淡出；筛选 hover 继续使用共享 `240ms / 360ms`，浮层开合使用 `320ms / 200ms`。
- 修复共享搜索清除按钮被浮层按钮样式污染、Attention 掩码受 30% 导出透明度削淡等共享问题。
- 修复 Plants 行高亮离开焦点时的直角残影：首末单元格圆角改为常驻，背景淡出过程中始终保持完整圆角。
- Plants 的 Device 数据改为可包含多个设备的集合，筛选顺序固定为 `Inverter / BMS / Heater`；表格按同一顺序组合显示为 `Inverter/BMS/Heater`。Running status 的未绑定态统一为 `Unbound`；Device、Connection、Running status 的多选都按并集匹配。

### 验证

- `npm run check` 通过，65 个 JavaScript 文件语法有效。
- 完整 `npm test` 通过（14 个套件），包含筛选/可视性、工作区标签、路由、构建配置、浮层、响应式、玻璃、主题、基础组件、动效与搜索。
- `npm run build:site:public` 通过，`dist` 198 个文件、约 1.45 MB。
- `npm run audit:assets` 通过，121 个运行资产全部可达，0 unused / 0 missing。
- 发布前完成本地 Git 收口：删除已被 `master` 取代的旧筛选分支和无新增提交的 `test` 分支，移除冗余合并前 stash；仅保留主工作区。
- Cloudflare 部署改由 `wrangler.jsonc` 启用 Workers Assets SPA 回退；`_redirects` 不再把业务路径重写到 `/index.html`，避免新版构建校验判定 HTML 后缀归一化循环。

### 工作区标签拖拽排序

- 标签支持按住后水平拖拽换位，跨过邻居时实时重排并保持指针下位置；释放后平滑吸附到最终槽位。
- 拖拽不激活被拖标签，不改变当前页面或 URL；同一次拖拽手势不会误触 click、关闭或切换。
- 溢出标签条支持边缘自动滚动；键盘可用 `Ctrl/Cmd + Shift + ←/→` 等价换位，并通过 live region 公布位置。
- 新增 `verify-workspace-tabs`，覆盖向前/向后跨多个邻居拖动、活动标签与 URL 保持、键盘换位和深浅主题截图。
- `npm run check` 通过（65 个 JavaScript 文件）；完整 `npm test` 14 个套件通过；`npm run build:site:public` 通过。

### 最近访问历史

- `Recently visited` 和左上角历史浮窗改为共享同一份跨标签访问归档；条目保存 `{route, params}`，不再把电站详情并入父级 `Plants`。
- 电站详情显示完整 `Plants / 电站名` 层级，父级和分隔符统一使用定义好的 Labels/Secondary，末级电站名使用 Labels/Primary。
- 首页行扩展到箭头前的可用宽度，历史浮窗扩为最多 `380px`，长路径可自然换行，不截断末级名称。
- 首页历史行在 hover / 键盘 focus 时使用一根覆盖完整路径的连续主色下划线，分隔符与各片段之间不再断线。

### 筛选滚动条统一

- Company 筛选浮窗改用 Plants 表格相同的共享滚动反馈，默认 `6px`、hover `8px`、圆角与拖动一致。
- Company 列表传入实际滚动内容节点并使用共享默认弹性模式；顶部下拉、底部上拉都会移动列表内容并同步缩短滑块，标题与搜索框保持固定。
- 浮层回弹空白改为透明，直接透出同一 Glass Surface，消除顶部与底部回弹时出现的明暗色块接缝。
- 公司树左侧容器内距收紧至约 `4px`、层级缩进改为 `12px`；展开按钮与复选框统一为 `16px` 方形，箭头调整为 `12px` 且两者垂直中心对齐，Company 面板扩大到 `288px`，名称与默认滑块之间仍保留约 `12px` 可见间距。
- Company 专用紧凑几何通过 `.is-company` 隔离；Device、Connection、Running status 恢复并保留标准内容内缩，不再被公司树的调宽规则带到浮窗边缘。
- Device、Connection、Running status 选项内容整体右移到约 `20px` 左内缩，选项按钮内文字再保留 `8px`，浮动选项背景同步内收；浮窗宽度和底部位置保持不变。
- 删除独立 `.wd-scrollbar` 及原生滚动条样式，并加入“需要回弹的滚动区传内容节点、无需回弹时显式关闭”的使用规则。

## 2026-10-28

### Home 路由返回

- 修复从 Plants 等页面返回 Home 时快捷入口、状态卡和统计区偶发重叠的问题。
- Home 重新可见后会在下一次绘制前重新测量绝对布局；直接深链进入其他页面再返回时也与刷新后的坐标一致。
- `verify-routing` 增加从 `/plants` 返回 Home 的分区间距回归断言。

### Plants 宽屏布局

- Plants 示例数据从 26 条增加到 46 条，使滚动条长度更接近长列表状态。
- 滚动条改为可动画的自定义滑块：默认 `6px`，hover 平滑增至 `8px` 并提亮，支持拖动；与面板右缘保持 `10px`，无实际横向溢出时不显示底部滚动条。
- 滚动条视觉轨道顶部从固定表头下方的数据内容起点开始，底部与内容底板保留安全间距；轨道自身裁切，避免拖动或亚像素舍入越界。
- 将滑块样式、拖动、上下越界弹性与回弹缩短抽为共享 `scroll-feedback` 组件；轨道底部保留 `10px` 安全留白，回弹过程中滑块同步收缩，松手后沿共享 spring 恢复。
- 列表在顶部和底部继续向外滚动时先呈现粘滞感，逐步显露最高 `16px` 的主题背景空白区，松手后以 `640ms` 共享 spring 节奏平缓回弹。
- 宽屏余量不再几乎全部分配给电站名列；`Plant name / Device / Power / Status / SN / Firmware / Last update` 的拉伸权重按面板宽度平滑过渡，右侧指标区获得更大的自适应间距。
- 1545px 紧凑布局与 1920px 宽屏布局均保持无横向滚动。

### 验证

- `npm run check` 通过，66 个 JavaScript 文件语法有效。
- 完整 `npm test` 通过（11 个套件）；`verify-routing` 覆盖 46 行、上下边界与底部留白、滑块长度与 hover/拖动、双向回弹缩短；`verify-components` 覆盖共享滚动反馈的独立挂载与销毁。

## 2026-10-26

### 路由与 URL

- Home、Plants 与各侧栏页面改用普通路径：`/home`、`/plants`、`/service`、`/statistics` 等；电站详情为 `/plants/:id`。
- 地址栏镜像当前激活工作区标签，刷新、复制链接、浏览器前进/后退不再回到首页；`/`、`/home.html`、`/index.html` 规范到 `/home`。
- 本地服务器与 Cloudflare `_redirects` 为深层路径返回 SPA 外壳，HTML 使用 `<base href="/">`；未使用会吞掉静态资源的全站代理。
- 新增 `tests/verify-routing.cjs`，覆盖根路径、列表/详情刷新、标签切换、前进后退、Coming soon 路由与未知 ID；文档新增 `docs/ROUTING.md`。

### 范围

- Plants 行点击进入 `/plants/:id`；详情视觉未立项，当前是明确的预览占位，不虚构设备数据或控制能力。
- 未接入后端、权限、实时数据或多标签跨刷新恢复。

## 2026-10-23

### 架构

- 排版运行期数据改为从 Figma 归档生成的 `src/pages/home/data/type-runtime.json`，只保留 `styles` 与 `rows`；发布产物不再携带完整设计归档。
- 工作区标签的面板关联改由页面传入：`createAppShell({workspacePanelId})` → `createWorkspaceTabs({panelId})`，共享组件不再写死首页节点 ID。
- 删除无引用的 `geometry-entry.css` / `.js`，连续圆角适配器统一由页面显式导入 `geometry.js` 启动。
- 清理已应用的过期搜索补丁、一次性调试探针和本地日志；同步架构、组件、顶栏标签和运行说明。

### 范围与验证

- 未改变首页视觉、交互、路由占位和业务数据；未引入框架、依赖、后端或新路由。
- `npm run check`、完整 `npm test`（10 个套件）与 `npm run build:site:public` 通过。
- 发布产物已检查：不再包含 `design/figma/`，首页、排版数据、字体与资产均从运行目录加载。

## 2026-10-22

### 全屏搜索

- 浅色模式降低全屏搜索遮罩不透明度与背景模糊，保留页面轮廓，不再变成平整灰面。
- 收敛浅色结果卡片的黑色投影和外沿，避免读成厚重黑底；深色材质保持不变。
- 全屏搜索与首页内联搜索共用同一份默认提示文字，不再分别维护。

### 动效

- 缩短全屏搜索退场：结果面板与搜索框各 `180ms`，错落 `40ms`。
- 背景遮罩延后 `70ms`、以 `490ms` 分段化开，内容退完后才明显变清晰，尾段不再突然消失。
- 保留已确认的 `980ms` 进场节奏；退场使用独立错落 token，不反向影响进场。

### 浮层菜单

- 新增共享菜单内胆 `.wd-menu` 与 `menu-popover.js`，`Language`、`Appearance`、`WattDesk`、`Recently visited` 统一标题、行高、悬停、勾选与尾距。
- 顶栏三个紧凑菜单统一为 `200px` 宽、`30px` 圆角；历史浮窗因路由名称较长保留 `280px`，内部结构与侧/底 `10px` 间距保持一致。
- 语言菜单补充 `简体中文`、`Deutsch`、`Čeština` 占位，仅提供本地视觉勾选；未接入本地化、持久化或新路由。
- 同步更新项目入口、设计规范、组件手册与需求记录，明确后续文本型浮窗必须复用同一套菜单结构。

### 范围

- 本次调整首页全屏搜索的材质、文案共享与动效节奏，以及顶栏/历史浮层菜单的共享内部结构。
- 语言占位只提供视觉勾选，未接入本地化、持久化或新路由。
- 未新增页面路由、后端能力或真实业务数据。

### 验证

- `npm run check` 通过，59 个 JavaScript 文件语法有效。
- `npm run build:site:public` 通过，产物 `dist/`，共 181 个文件。
- `verify-floating-surfaces` 通过。
- 已知既有问题：`verify-home.cjs` 的账户箭头颜色断言只等待 `320ms`，而共享颜色过渡为 `360ms`，会读到中间色；与本轮搜索及浮窗改动无关。

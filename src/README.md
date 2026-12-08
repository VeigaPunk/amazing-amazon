# Amazing Amazon — re-release build

The cleaned-up package for Joao to review and upload. Source is
`src/` in this repo; the zips are produced by `./build.sh` and are
not committed.

## Source

Converted from the GreasyFork userscript "Amazing Amazon LibGen
integration" v2.3.3 (MIT, by klaufir / VeigaPunk), the only readable
source found — no GitHub repo for the extension existed before this
one. Version 2.4.0, above both the 2.1.0 store version and the 2.3.3
userscript.

## What it does (unchanged)

Adds a "LibGen Search" box on Amazon book pages with three buttons —
Author + Title, Title, Author — that link to libgen.li searches for
the title/author shown on the page. Runs only on book pages
(amazon.com, .com.br, .fr, .de, .co.uk, .ca, .in).

## What was removed / changed (unbloating)

- ISBN-10/13 extraction removed — collected but never used by any
  search rule.
- `String.prototype.dformat` / `dkeys` removed — replaced with a
  local `formatUrl` helper (no prototype pollution).
- Both `console.log` lines removed.
- Userscript `@downloadURL` / `@updateURL` removed (no remote code).
- The ~2–3 KB base64 LibGen logo replaced with a ~300-byte inline
  SVG book icon (local data URI, no fetch).
- Fixed: `getNodeId` dummy `https://_` URL fallback, `?.map` on an
  array that is never null, redundant `!= null` on a boolean.
- No behaviour change otherwise: same links, same book gating,
  same 80×150 ms retry + MutationObserver, same local CSS.

## Privacy stance

- **No permissions at all** — no `tabs` (unused in the code), no
  `activeTab`, no host permissions beyond the content-script matches.
- No fetch / XHR / WebSocket / storage / analytics / background /
  remote code. The extension makes zero network requests.
- The only external contact is the browser navigating to libgen.li
  when the user clicks a search button.
- Reads only the book title and author from the Amazon page already
  being viewed; that data stays in the browser.

## Firefox vs Chrome

Same `content.js` and icons. The Firefox manifest adds only the
`browser_specific_settings.gecko` block (`id`:
`amazing-amazon@veigapunk`, `data_collection_permissions`:
`{ "required": ["none"] }`, `strict_min_version`: `109.0`) and
drops the Chrome `$schema` key. See `manifest.firefox.json`.

## Still needed before submitting (Joao)

- Check the Chrome Web Store developer dashboard for the real
  takedown reason on item `djlaljfmfiaiicnajfnkpdlegmdnpomc` —
  decide reinstate vs new version on the same item; do not create
  a duplicate item / new account.
- Host the privacy policy (`PRIVACY.md` — fill in contact email
  and date) at a public HTTPS URL and link it in the listings.
- Trader declaration in the Chrome dashboard (likely non-trader).
- Screenshots / promo image — reuse the Feb 2026 ones if available,
  else re-shoot from a test Amazon book page.
- Load the unpacked folder in a fresh Chrome profile and in
  Firefox (`about:debugging` → Load Temporary Add-on) and test on
  amazon.com and amazon.com.br book pages before uploading.

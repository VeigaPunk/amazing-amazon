# Amazing Amazon

**Latest release:** [github.com/VeigaPunk/amazing-amazon/releases/latest](https://github.com/VeigaPunk/amazing-amazon/releases/latest) — chrome.zip · edge.zip · firefox.zip

A clean integration between Amazon and LibGen. It adds direct search
shortcuts on Amazon book pages so you can quickly check a title
before deciding to buy.

When you are viewing a book on Amazon, the extension reads the book's
title and author from that page and shows a "LibGen Search" box with
three buttons — **Author + Title**, **Title**, **Author** — that open
a search for that title/author on Library Genesis (libgen.li).
Nothing happens until you click a button. It does not download books,
does not scrape Amazon, and does not change prices or purchase flows.

## Privacy stance

- **No permissions at all** — no `tabs`, no `activeTab`, no host
  permissions beyond the content-script matches.
- No fetch / XHR / WebSocket / storage / analytics / background /
  remote code. The extension makes **zero network requests**.
- The only external contact is the browser navigating to libgen.li
  when *you* click a search button.
- Reads only the book title and author from the Amazon page you are
  already viewing; that data stays in your browser.
- Full policy: [PRIVACY.md](PRIVACY.md) (fill in the contact email
  and date before hosting it for a store listing).

Runs only on book pages on amazon.com, .com.br, .fr, .de, .co.uk,
.ca, .in. Manifest V3, one content script, local CSS, no build step.

## History

- v2.1.0 (Feb 2026) — published on the Chrome Web Store, item
  `djlaljfmfiaiicnajfnkpdlegmdnpomc`. Later taken down for an
  unknown reason; no takedown email was found in Gmail. LibGen /
  copyright is the most likely cause, but it is **not confirmed** —
  check the Chrome Web Store developer dashboard for the real reason
  before re-submitting.
- v2.3.3 (Mar 2026) — GreasyFork userscript version (MIT), the only
  readable source found; no repo existed before this one.
- v2.4.0 (Dec 2026) — this repo. Converted from the v2.3.3
  userscript, unbloated and privacy-hardened: unused ISBN
  extraction removed, `String.prototype` helpers replaced with a
  local helper, console logs and userscript self-update headers
  removed, the base64 logo replaced with a tiny inline SVG icon,
  and the unused `tabs` permission dropped. Same behaviour, same
  three LibGen links.

## Load unpacked (test before uploading)

**Chrome / Edge:** `chrome://extensions` → Developer mode →
Load unpacked → pick `dist/chrome` (after building, see below) or
`src` with the Chrome manifest. Open an Amazon book page and check
the LibGen Search box appears; DevTools → Network should show zero
requests from the extension before you click a button.

**Firefox:** `about:debugging` → This Firefox → Load Temporary
Add-on → pick `dist/firefox/manifest.json`. Same checks on an
Amazon book page. (Temporary add-ons are removed when Firefox
restarts; a signed build from AMO is needed for permanent install.)

## Build the store zips

```sh
./build.sh
```

Produces `dist/chrome/amazing-amazon-2.4.0.zip` (Chrome Web Store)
and `dist/firefox/amazing-amazon-2.4.0-firefox.zip` (addons.mozilla.org).
The zips are **not committed** — they are release artifacts. Attach
them to a GitHub release when cutting a version.

Icons: `src/icons/` holds the 16/48/128 px icons as base64 text
(`*.png.b64`) — the repo was first pushed through a text-only
channel that can't carry binary files. `build.sh` decodes them;
if you later commit real PNGs there (via git or the GitHub web UI),
those are used instead and the matching `.b64` file can be deleted.

The Firefox manifest differs from Chrome's only in its
`browser_specific_settings.gecko` block:

- `id`: `amazing-amazon@veigapunk` (required to sign an MV3
  add-on, permanent)
- `data_collection_permissions`: `{ "required": ["none"] }`
  (required for new AMO submissions since Nov 3, 2025)
- `strict_min_version`: `109.0`

## Store status

- **Chrome Web Store:** re-release pending. Check the dashboard
  for the takedown reason on the existing item first — reinstate /
  resubmit on the same item, do not create a duplicate item or a
  new account.
- **Firefox Add-ons (AMO):** not submitted yet. Needs a free
  Mozilla account, the privacy policy hosted at a public HTTPS URL,
  and listing screenshots. Review is automated validation first,
  then possible manual review (Mozilla estimate 3 days–3 weeks).
- **LibGen policy risk is real on both stores.** Chrome can reject
  for facilitating copyright infringement; AMO reviewers don't
  screen for copyright, but the content policy rejects add-ons
  whose primary purpose is facilitating access to pirated
  materials. Releasing LibGen as-is is a calculated risk, not a
  guaranteed rejection — it was accepted on Chrome in Feb 2026.

## Source

Converted from the GreasyFork userscript "Amazing Amazon LibGen
integration" v2.3.3 (MIT) by klaufir / VeigaPunk. License: MIT —
see [LICENSE](LICENSE).

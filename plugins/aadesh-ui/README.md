# aadesh UI

All of aade-sh's bb UI in one plugin. It replaces six separate plugins:

| Part | Was | What it does | Source |
| --- | --- | --- | --- |
| Chat | Beautiful Chat | Restyles bb's chat: composer, messages, work rows, banners, approval cards. Corners are square (4px) by default, or soft. | `src/chat` |
| Sidebar | aade-sh Sidebar | A calm, T3 Code–style thread list with sub-sessions, an icon rail drawn with Lucide icons, and a compact top bar (search and New thread). | `src/sidebar` |
| Fonts | Fonts | Local font families and type tuning per browser, under Settings → Fonts. | `src/fonts` |
| Keys | Bbium | Vimium-style keys: `f` hints, `j`/`k` and `d`/`u` scroll, `gg`/`G`, `i` for the composer. | `src/keys` |
| Preview | Preview Layout | Markdown file previews keep a maximum width (80 characters), centering, and top space (24px) whatever the colour scheme. | `src/preview` |
| Themes | Flexoki | The Flexoki light and dark palettes with matching code themes. | `themes/` |

`app.tsx` registers the five code parts; the themes are declared in
`package.json` (`bb.themes`).

## Turn it on

```sh
bb plugin install path:.     # on the machine that runs the bb server
```

Then, under **Settings → Appearance**: pick **aadesh UI** for **Sidebar**,
**aadesh UI rail** for **Navigation**, and **Flexoki** under themes if you want
it. Turn off the six old plugins, or each part runs twice.

## Settings

One list under Settings → Plugins → aadesh UI, or `bb plugin config aadesh-ui`.
Labels start with their part:

- **Chat ·** the Beautiful Chat switches (`loader`, `toolChips`, `corners`,
  `workRows`, `promptBar`, …). See `skills/beautiful-chat/SKILL.md`.
- **Sidebar ·** `titleSize` (`13`–`16`, default `14`), `machineIcons` (`name=icon` pairs, e.g. `yavin=mac-mini`; icons `laptop`, `mac-mini`, `raspberry-pi`).
- **Keys ·** `vimKeys`, `disabledKeys`, `hintCharacters`, `scrollStep`,
  `theme`, `customCss`. See `skills/bbium/SKILL.md`.
- **Preview ·** `previewWidth` (20–200 characters, default 80),
  `previewCentered` (default on), `previewTopSpace` (0–256px, default 24).
  See `skills/preview-layout/SKILL.md`.
- **Dev ·** `devSnapshots` (default off): lets the UI audit ask the page for
  a scrambled snapshot. See "UI audit" below.

Fonts keeps its choices in each browser (Settings → Fonts), so it has no
plugin settings. Its saved choices from the old Fonts plugin carry over, as do
the sidebar's open/closed sub-session choices.

## Development

```sh
npm test            # chat, sidebar, keys, and preview tests; Node's built-in runner, no install needed
npm run test:fonts  # Fonts tests; needs npm install (vitest, jsdom)
bb plugin build     # bundles dist/; needs no node_modules
npm install && npm run typecheck
```

Part-level detail: `skills/beautiful-chat/SKILL.md` (chat),
`skills/aadesh-ui-sidebar/SKILL.md` (sidebar), `skills/bbium/SKILL.md` (keys),
`docs/fonts-spec.md` (fonts).

## UI audit

A check of the live app against the design rules: text sizes only from the
scale, no monospace in sans rows, corners at most 4px, no cut text, and bb
icons drawn as Lucide. It works on page snapshots that the page scrambles
before they leave it (every letter and digit replaced, pictures blanked), so no
readable text is stored or read.

With a bb window open, run from this folder:

```fish
npm run build; and scripts/ui-audit-remote.sh <ssh-host-of-bb-server> /tmp/aadesh-ui-audit
```

The script turns **Dev · Page snapshots** on for the run, asks the page for a
snapshot (`snapshot.request`), fetches it (`snapshot.latest`), then turns the
setting off again and deletes the server's copies (`snapshot.clear`). It
audits the snapshot in headless Chromium with this checkout's `dist/app.css`,
so a build is checked before it is deployed. `scripts/ui-audit.js` holds the
rules and the zones.

## Licence

MIT. Parts come from MIT-licensed plugins by Diip3sh (Beautiful Chat), Gustavo
Tramontina (Fonts), Andrej Kostal (Bbium), and Steph Ango with Alex Ponomar
(Flexoki), plus Lucide icons; see THIRD_PARTY_NOTICES.md.

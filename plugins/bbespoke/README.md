# BBespoke

Plugin id: `bbespoke`. A calmer bb UI in one plugin:

| Part | What it does | Source |
| --- | --- | --- |
| Chat | Restyles bb's chat: composer, messages, work rows, banners, approval cards. Corners are square (4px) by default, or soft. | `src/chat` |
| Sidebar | A calm, T3 Code–style thread list with sub-sessions, an icon rail drawn with Lucide icons, and a compact top bar (search and New thread). | `src/sidebar` |
| Fonts | Local font families and type tuning per browser, in the settings page's Fonts tab. | `src/fonts` |
| Keys | Vimium-style keys: `f` hints, `j`/`k` and `d`/`u` scroll, `gg`/`G`, `i` for the composer. | `src/keys` |
| Preview | Markdown file previews keep a maximum width (80 characters), centering, and top space (24px) whatever the colour scheme. | `src/preview` |
| Themes | The Flexoki light and dark palettes with matching code themes. | `themes/` |
| Settings | The plugin's own settings page: one tab per part, controls on the left and a live sample on the right. | `src/settings` |
| Dev | Scrambled page snapshots for the UI audit; off by default. | `src/dev` |

`app.tsx` registers the seven code parts in the page; `server.ts` declares the
settings and the RPC calls (settings page saves, page snapshots); the themes
are declared in `package.json` (`bb.themes`).

## Turn it on

```sh
bb plugin install path:.     # on the machine that runs the bb server
```

Then, under **Settings → Appearance**: pick **BBespoke** for **Sidebar**,
**BBespoke rail** for **Navigation**, and **Flexoki** under themes if you want
it.

## Settings

![The BBespoke settings page on the Sidebar tab: title size, machine icons, folder order and the Move to Inactive slider, with a live sample of the cards](screenshots/settings-page.png)

The plugin has its own page: Settings → Plugins → BBespoke, or the brush
button at the bottom of the rail. It has a tab for Sidebar, Chat, Fonts, Keys,
and Preview, and the Page snapshots switch at the bottom. It hides bb's flat
list of the same settings on that page only. bb still stores every value, so
`bb plugin config bbespoke` reads and writes them too; their labels start with
their part:

- **Chat ·** the restyle switches (`loader`, `toolChips`, `corners`,
  `workRows`, `promptBar`, `appChrome`, `threadPanel`, `lucideIcons`, …). See
  `skills/bbespoke-chat/SKILL.md`.
- **Sidebar ·** `titleSize` (`13`–`16`, default `14`), `machineIcons` (`name=icon` pairs, e.g. `studio=mac-mini`; icons `laptop`, `mac-mini`, `raspberry-pi`),
  `folderOrder` (`az`, `newest` or `custom`, default `az`), `folderCustomOrder`
  (project IDs; dragging a folder writes it), `inactiveAfter` (days:
  `0.5` to `90` in 14 steps, or `never`; default `5`). See `skills/bbespoke-sidebar/SKILL.md`.
- **Keys ·** `vimKeys`, `disabledKeys`, `hintCharacters`, `scrollStep`,
  `theme`, `customCss`. See `skills/bbespoke-keys/SKILL.md`.
- **Preview ·** `previewWidth` (20–200 characters, default 80),
  `previewCentered` (default on), `previewTopSpace` (0–256px, default 24).
  See `skills/bbespoke-preview/SKILL.md`.
- **Dev ·** `devSnapshots` (default off): lets the UI audit ask the page for
  a scrambled snapshot. See "UI audit" below.

Fonts keeps its choices in each browser (the Fonts tab), so it has no
plugin settings.

## Development

```sh
npm test            # every part but fonts; Node's built-in runner, no install needed
npm run test:fonts  # Fonts tests; needs the install below (vitest, jsdom, Testing Library)
bb plugin build     # bundles dist/; needs no node_modules
```

To type-check (npm 10 stops on jsdom's optional canvas peer, so leave peers
out; the second line adds packages that only their types need, because bb
supplies them when the plugin runs):

```sh
npm install --legacy-peer-deps --no-package-lock
npm install --no-save --legacy-peer-deps --no-package-lock @radix-ui/react-popover @radix-ui/react-dropdown-menu @testing-library/dom hono @types/better-sqlite3
npm run typecheck
```

Part-level detail: `skills/bbespoke-chat/SKILL.md` (chat),
`skills/bbespoke-sidebar/SKILL.md` (sidebar), `skills/bbespoke-keys/SKILL.md` (keys),
`skills/bbespoke-preview/SKILL.md` (preview), `docs/fonts-spec.md` (fonts).

### How a part is built

- `register.tsx` registers the part's slots or content script on the app
  (`src/plugin-app.ts` types it); `app.tsx` calls each one.
- `settings-def.ts` declares the part's settings (`satisfies
  SettingsDefinition`, from `src/settings/definition.ts`);
  `src/settings/all-settings.ts` joins them into the one list the server
  declares.
- A pure module reads the stored values, which are untrusted: chat
  `settings.ts`, keys `config.ts`, preview `layout.ts`, sidebar
  `type-scale.ts` and `machine-icons.ts`. Each takes values that have not
  loaded yet and gives the defaults. `src/values.ts` holds the shared
  `oneOf` and `clamp`.
- Pure modules have `*.test.ts` files next to them, run by `npm test`.

Names in the page: attributes, CSS variables and classes start with
`bbespoke-` (`data-bbespoke-*`, `--bbespoke-*`). The chat uses
`bbespoke-chat-*`, the keys `bbespoke-keys-*` (Custom CSS can set the
`--bbespoke-keys-*` variables), and the fonts `data-bbespoke-fonts` and the
`bbespoke-fonts:*` browser storage keys.

## UI audit

A check of the live app against the design rules: text sizes only from the
scale, no monospace in sans rows, corners at most 4px, no cut text, and bb
icons drawn as Lucide. It works on page snapshots that the page scrambles
before they leave it (every letter and digit replaced, pictures blanked), so no
readable text is stored or read.

Turn on **Dev · Page snapshots** to show the camera button in the sidebar footer, then click it to start a three-second countdown or click it again to cancel. The button shows the saved snapshot number, which you can find with `snapshot.list` and use with `snapshot.get` by passing `{ "id": 12 }` as RPC input for snapshot 12.

With a bb window open, run from this folder:

```fish
npm run build; and scripts/ui-audit-remote.sh <ssh-host-of-bb-server> /tmp/bbespoke-audit
```

The script turns **Dev · Page snapshots** on for the run, asks the page for a
snapshot (`snapshot.request`), fetches it (`snapshot.latest`), then turns the
setting off again and deletes the server's copies (`snapshot.clear`). It
audits the snapshot in headless Chromium with this checkout's `dist/app.css`,
so a build is checked before it is deployed. `scripts/ui-audit.js` holds the
rules and the zones.

## Licence

MIT. It includes code from MIT-licensed bb plugins by Diip3sh, Gustavo
Tramontina, Andrej Kostal, and Steph Ango with Alex Ponomar, plus Lucide
icons; see THIRD_PARTY_NOTICES.md for their notices.

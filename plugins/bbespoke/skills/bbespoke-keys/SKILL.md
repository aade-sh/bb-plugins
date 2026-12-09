---
name: bbespoke-keys
description: Configure the keys part of the BBespoke plugin - Vimium-style keys in bb (f hints, j/k d/u scroll, gg/G, i). Use to change hint colors, size, font, position, theme, hint letters, scroll step, or to turn the keys off. Triggers - BBespoke keys, hint style, hint colors, vim keys in bb, f hints look.
---

# BBespoke keys

The keys part of BBespoke adds keyboard control to the bb app. Keys work when focus is outside a text field (`Esc` leaves the composer):
`f` hints, `j`/`k` scroll, `d`/`u` half a screen, `gg`/`G` top and bottom, `i` composer.
Keys listed in `disabledKeys` are left to bb and other plugins (e.g. `jk` when another plugin switches threads with j/k).

The Keys tab of the plugin's settings page (Settings → Plugins → BBespoke) sets the same values: a Vim keys switch, keycaps to leave single keys to bb, the hint theme with a sample, and (folded) hint letters, scroll step, and custom CSS.

## Read and change settings

```sh
bb plugin config bbespoke                         # show all values
bb plugin config bbespoke set theme bb
bb plugin config bbespoke set scrollStep 120
bb plugin config bbespoke set disabledKeys jk     # leave j/k to the sidebar
bb plugin config bbespoke set customCss '[data-bbespoke-keys-root] { --bbespoke-keys-font-size: 13px; }'
bb plugin config bbespoke unset customCss         # back to default
```

Changes apply live in every open bb window. No reload.

| Key              | Type    | Default          | Meaning                                                                                                                                                              |
| ---------------- | ------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vimKeys`        | boolean | `true`           | Turn all keys on or off                                                                                                                                              |
| `disabledKeys`   | string  | empty            | Keys BBespoke does not handle, any of `f i j k d u g G` (case matters). Other characters are dropped                                                                     |
| `hintCharacters` | string  | `sadfjklewcmpgh` | Label letters, home row first. Non a-z letters are dropped; fewer than 2 = default                                                                                   |
| `scrollStep`     | number  | `70`             | Pixels per `j`/`k` (max 2000)                                                                                                                                        |
| `theme`          | select  | `keycap`         | `keycap` bb-style key chips (typed letters in the accent color), `vimium` yellow, `bb` app accent, `mono` text color on background; all but vimium follow light/dark |
| `customCss`      | string  | empty            | CSS appended after the theme, so it wins                                                                                                                             |

## Style hints with customCss

Set variables on `[data-bbespoke-keys-root]`. Each one has a default, so set only what changes.

| Variable                                | Default                     | Controls                                        |
| --------------------------------------- | --------------------------- | ----------------------------------------------- |
| `--bbespoke-keys-bg`                            | theme                       | Label background                                |
| `--bbespoke-keys-fg`                            | theme                       | Label text color                                |
| `--bbespoke-keys-border`                        | theme                       | Border color                                    |
| `--bbespoke-keys-shadow`                        | `0 1px 3px rgba(0,0,0,.35)` | Box shadow                                      |
| `--bbespoke-keys-radius`                        | `3px`                       | Corner radius                                   |
| `--bbespoke-keys-padding`                       | `1px 4px`                   | Padding                                         |
| `--bbespoke-keys-font`                          | system monospace            | Font family                                     |
| `--bbespoke-keys-font-size`                     | `11px`                      | Font size                                       |
| `--bbespoke-keys-font-weight`                   | `600`                       | Font weight                                     |
| `--bbespoke-keys-letter-spacing`                | `.04em`                     | Letter spacing                                  |
| `--bbespoke-keys-text-transform`                | `uppercase`                 | `none` shows lowercase labels                   |
| `--bbespoke-keys-opacity`                       | `1`                         | Whole label opacity                             |
| `--bbespoke-keys-typed-opacity`                 | `.35`                       | Opacity of letters already typed                |
| `--bbespoke-keys-typed-color`                   | `inherit`                   | Color of letters already typed                  |
| `--bbespoke-keys-border-bottom`                 | `1px`                       | Bottom border width (keycap edge)               |
| `--bbespoke-keys-offset-x` / `--bbespoke-keys-offset-y` | `0px`                       | Shift labels from the element's top-left corner |

Insert mode: while the composer has focus, keys type text. The composer then gets a ring and an `INSERT · ESC` badge. Set these variables on `[data-promptbox]` (not on `[data-bbespoke-keys-root]`):

| Variable               | Default          | Controls                         |
| ---------------------- | ---------------- | -------------------------------- |
| `--bbespoke-keys-insert-color` | theme            | Ring and badge color             |
| `--bbespoke-keys-insert-fg`    | theme            | Badge text color                 |
| `--bbespoke-keys-insert-width` | `2px`            | Ring width; `0px` hides the ring |
| `--bbespoke-keys-insert-badge` | `block`          | `none` hides the badge           |
| `--bbespoke-keys-insert-label` | `"INSERT · ESC"` | Badge text, a CSS string         |

bb theme tokens work as values: `var(--primary)`, `var(--primary-foreground)`, `var(--foreground)`, `var(--background)`, `var(--accent)`, `var(--border)`, `var(--font-mono)`, `var(--font-sans)`, `var(--radius)`.

Selectors for anything the variables do not cover:

- `[data-bbespoke-keys-root]` - fixed full-window layer that holds all labels
- `[data-bbespoke-keys-root] .bbespoke-keys-hint` - one label
- `[data-bbespoke-keys-root] .bbespoke-keys-hint .typed` - letters already typed

Example - larger lowercase labels in the bb accent color, nudged up:

```sh
bb plugin config bbespoke set theme bb
bb plugin config bbespoke set customCss '[data-bbespoke-keys-root] { --bbespoke-keys-font-size: 13px; --bbespoke-keys-text-transform: none; --bbespoke-keys-radius: 6px; --bbespoke-keys-offset-y: -4px; }'
```

## Verify a style change

1. Run `bb plugin config bbespoke` and check the stored value.
2. Ask the user to press `Esc` then `f` in bb and confirm the look. Labels close with `Esc`.

CSS is not validated. A syntax error drops the broken rule, and the theme still applies.

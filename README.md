# bb-plugins

The home of **BBespoke** (plugin id `bbespoke`), a calmer bb UI in one plugin:
the chat restyle, a calm T3-style sidebar and rail, local fonts, Vimium-style
keys, Markdown preview layout, and the Flexoki themes. See
`plugins/bbespoke/README.md`.

![BBespoke in bb: the sidebar with project folders, a pinned thread, and a parent thread open with its three sub-sessions on Codex, Pi and opencode, next to the restyled chat](plugins/bbespoke/screenshots/sidebar-and-chat.png)

![Flexoki dark, with a sub-session open and the drag grip on a folder heading](plugins/bbespoke/screenshots/flexoki-dark.png)

## Layout

```
plugins/bbespoke/   the plugin
marketplace.json    bb marketplace catalog for this repo
.bb/plugins.json    bb collection manifest (lets bb resolve --plugin <name>)
```

## Install

From the bb marketplace, or through this repo's own catalog (browse, install,
and update in bb's plugin UI):

```fish
bb marketplace add "git:https://github.com/aade-sh/bb-plugins.git@main"
```

Or directly:

```fish
bb plugin install "git:https://github.com/aade-sh/bb-plugins.git@main" --plugin bbespoke
```

For development, install the checkout by path on the machine that runs the
bb server (`bb plugin install path:plugins/bbespoke`), then `bb plugin
reload bbespoke` after each build.

## Release

The marketplace entry resolves a tag range (`^0.5.0`) with the prefix
`bbespoke/`. To release, bump `version` in `plugins/bbespoke/package.json`,
then tag and push:

```fish
git tag -a bbespoke/v0.5.1 -m "BBespoke 0.5.1"; and git push origin main --tags
```

A new minor version (for example `0.6.0`) also needs the `range` in
`marketplace.json` raised, because a caret range on 0.x stays inside one minor
version. `bb marketplace refresh aadesh-plugins` re-reads the catalog.

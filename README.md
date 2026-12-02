# bb-plugins

aade-sh's own bb plugins. Today that is one plugin, **aadesh-ui**: the chat
restyle, a calm T3-style sidebar and rail, local fonts, Vimium-style keys,
Markdown preview layout, and the Flexoki themes. See
`plugins/aadesh-ui/README.md`.

Third-party plugins (burn, for example) come straight from their upstream or
the community marketplace, not from this repo.

## Layout

```
plugins/aadesh-ui/  the plugin (merged from beautiful-chat, fonts, bbium,
                    flexoki, and Preview Layout; see provenance.json)
marketplace.json    bb marketplace catalog for this repo
.bb/plugins.json    bb collection manifest (lets bb resolve --plugin <name>)
provenance.json     where the plugin's code came from
AUDIT.md            security audit of the third-party code aadesh-ui started from
scripts/vendor.sh   copy a third-party plugin in at a pinned tag, if ever needed
```

## Install

Through this repo's marketplace (browse, install, and update in bb's plugin UI):

```fish
bb marketplace add "git:https://github.com/aade-sh/bb-plugins.git@main"
```

Or directly:

```fish
bb plugin install "git:https://github.com/aade-sh/bb-plugins.git@main" --plugin aadesh-ui
```

For development, install the checkout by path on the machine that runs the
bb server (`bb plugin install path:plugins/aadesh-ui`), then `bb plugin
reload aadesh-ui` after each build.

## Release

The marketplace entry resolves a tag range (`^0.3.0`) with the prefix
`aadesh-ui/`. To release, bump `version` in `plugins/aadesh-ui/package.json`,
then tag and push:

```fish
git tag -a aadesh-ui/v0.3.2 -m "aadesh-ui 0.3.2"; and git push origin main --tags
```

A new minor version (`0.4.0`) also needs the `range` in `marketplace.json`
raised. `bb marketplace refresh aadesh-plugins` re-reads the catalog.

## Vendoring a third-party plugin

```fish
scripts/vendor.sh <upstream-git-url> <tag> <name> [<subdirectory>]
```

The script copies the source at the tag into `plugins/<name>` and records
the commit in `provenance.json`. Audit it (see `AUDIT.md`) before you install
it, and add it to `marketplace.json` and `.bb/plugins.json`.

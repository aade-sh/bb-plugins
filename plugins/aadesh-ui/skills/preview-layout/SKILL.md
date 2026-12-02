---
name: preview-layout
description: Inspect or change Markdown file-preview width, centering, and top space in the aadesh UI plugin, independently of the active BB colour scheme.
---

# Preview layout

The preview part of the aadesh UI plugin (formerly the Preview Layout plugin)
sets the width and spacing of Markdown **file previews**. Use BB's plugin
settings commands; the plugin ID is `aadesh-ui`.

```fish
bb plugin config aadesh-ui
bb plugin config aadesh-ui set previewWidth 80
bb plugin config aadesh-ui set previewCentered true
bb plugin config aadesh-ui set previewTopSpace 24
```

`previewWidth` is a whole number from 20 to 200, in CSS character units (`ch`),
and is a maximum: narrow panels use their full width. `previewTopSpace` is a
whole number from 0 to 256, in pixels. Defaults are 80, true, and 24. A value
outside its range falls back to the default. Changes apply live to connected
clients; no reload is needed.

Use the normal BB theme picker or `bb theme set` to change colours. The
selector targets Markdown file previews only; chat messages, diffs, and source
editors are out of scope. A theme may add its own layout rules.

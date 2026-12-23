---
documentationVersion: 1
visuallyjsVersion: 2
ready: true
---

# Flowchart in Svelte

Build a fully featured flowchart with support for pluggable shape libraries, vertex resize/rotate, export to SVG/PNG/JPG and Mermaid import/export.

> **For coding agents.** This guide explains how the starter works and where to make changes. If you already have it running, jump to [Architecture](#architecture).

## Run this starter locally

Use Node.js 22.12 or later in the Node.js 22 release line.

```bash
git clone --branch 2.x https://github.com/visuallyjs-svelte/flowchart.git
cd flowchart
npm install
npm run dev
```

Open the URL printed by Vite. You should see a sample flowchart and a shape palette. Drag a connected shape and check that its connectors follow it.

## Architecture

The palette, inspector, canvas and Mermaid dialog share one model through `SurfaceProvider`. [mermaid-codec.js](src/mermaid-codec.js) handles text conversion. The modal decides when parsed data should replace the drawing.

[MermaidModal](src/MermaidModal.svelte) reads `surface.current` from `useSurface` and waits for `tick` after clearing the model. [ColorField](src/ColorField.svelte) binds colour changes to inspector fields.

## Project structure

- [ColorField](src/ColorField.svelte) binds the native colour input through vjs-att and retains recent colours across selections.
- [App](src/App.svelte) composes the views and binds their inputs.
- [mermaid-codec.js](src/mermaid-codec.js) — `exportMermaid` and `importMermaid` translate between graph data and text.
- [Global styles](src/index.css) provide the entry point for the layout and theme.

## Initialisation

[main.js](src/main.js) imports the stylesheet and mounts `App` on the `root` element in [index.html](index.html). [Vite](vite.config.js) compiles Svelte components with the Svelte plugin. App receives `/dataset.json` as its URL. Serve the [sample](public/dataset.json) at the site root.

## Data model

The [sample dataset](public/dataset.json) includes these fields on its first node.

```json
{
  "id": "2",
  "type": "decision",
  "label": "Is it in the public domain?",
  "x": -250,
  "y": -500
}
```

The example decision stores its question in `label`. Edges refer to its id, so changing the question leaves the branches connected. The export reads the current graph, including edits made since the sample loaded.

## Rendering

`InspectorComponent` exposes the selected object through `bind:current`. The inspector renders the matching controls and VisuallyJS commits changes to fields marked `vjs-att`.

The shape palette and inspector act on the surface. Image export uses the built-in export controls.

## User interactions

Open Mermaid to run `exportMermaid` on `model.exportData()`. On import, `handleImport` calls `importMermaid` first. A result with no nodes or edges leaves the current drawing in place. Otherwise the modal clears and reloads the model, schedules `zoomToFit` and displays parser warnings.

## Custom functionality

The codec handles direction and optional styles. The sample round-trip preserved eleven nodes and fourteen edges.

## Extending the application

Change the first decision label in [dataset.json](public/dataset.json). Check the exported text for that question. Import it and confirm the outgoing branches remain connected. Try an empty import to check the rejection path.

## Related documentation

See [Building a rich content app](https://visuallyjs.com/docs/apps/building-an-app?lib=svelte) for component setup and [Adding interactivity](https://visuallyjs.com/docs/apps/adding-interactivity?lib=svelte) for event handling.

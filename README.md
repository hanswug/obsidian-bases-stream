# Stream for Bases

Adds an editable **Stream** view to [Obsidian Bases](https://help.obsidian.md/bases) for browsing and editing notes inline — ideal for daily streams, fleeting notes, journals, and logs.

Forked from [edrickleong/obsidian-feed-bases](https://github.com/edrickleong/obsidian-feed-bases).

## Features

- **Customizable card titles**: Choose between **File name**, **First heading** (with automatic fallback to a cleaned, cropped first line), **Date created**, or **None**.
- **Opt-in date & time**: Display created or modified timestamps right in the card header with any Moment.js format (e.g. `HH:mm`, `h:mm A`, `MMM D, YYYY · HH:mm`).
- **Bottom properties & tags**: Opt-in row-by-row footer driven directly by the native Bases **Properties** toolbar, rendering clickable tags, links, checkboxes, dates, and formulas natively.
- **Full native sorting**: Preserves Obsidian Bases's built-in **Sort** menu (A–Z, date created, date modified, custom properties, formulas, and multi-level sort).
- **Shrink-to-fit vertical sizing**: Compact empty states and embedded CodeMirror editors that shrink cleanly to fit inside Daily Notes without giant blank boxes.
- **Live inline editing**: Click any card to edit directly in Obsidian's live preview editor, with changes saved automatically.

## Installation

Requires Obsidian **v1.10.2** or later.

### Manual install

1. Build the plugin (`npm install && npm run build`).
2. Copy `main.js`, `manifest.json`, and `styles.css` into `<Vault>/.obsidian/plugins/bases-stream/`.
3. Reload Obsidian and enable **Stream for Bases** in **Settings → Community plugins**.

### Install via BRAT

Once published to GitHub, add the repository URL in BRAT (**Add beta plugin**).

## License

MIT License. Based on original work by Edrick Leong.

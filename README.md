# Stream for Bases

Adds an editable **Stream** view to [Obsidian Bases](https://help.obsidian.md/bases) for browsing, filtering, sorting, and editing notes inline — ideal for daily streams, fleeting notes, journals, and logs.

![Stream for Bases embedded in a Daily Note](docs/stream-daily-note.png)

## Features

- **Customizable card titles** — Choose between **File name**, **First heading** (with automatic fallback to a cleaned, cropped first line that updates live as you type), **Date created**, or **None**.
- **Opt-in date & time** — Display created or modified timestamps right in the card header using any Moment.js format (e.g. `h:mm A`, `HH:mm`, `MMM D, YYYY · HH:mm`).
- **Bottom properties & tags** — Opt-in row-by-row footer driven directly by the native Bases **Properties** toolbar, rendering clickable tags, wikilinks, URLs, checkboxes, dates, and formulas natively, with an option to hide empty properties.
- **Full native sorting & filtering** — Preserves Obsidian Bases's built-in **Sort**, **Filter**, and **Search** toolbars (A–Z, Z–A, date created, date modified, custom properties, formulas, and multi-level sort).
- **Shrink-to-fit vertical sizing** — Full-width single-column cards with compact empty states and embedded CodeMirror editors that grow and shrink smoothly inside Daily Notes without giant blank boxes.
- **Live inline editing** — Click any card to edit directly in Obsidian's Live Preview editor with changes saved automatically.

## View Options

Open the view selector in any Base toolbar and click the chevron next to your Stream view to configure it:

![Stream for Bases view configuration options](docs/stream-options.png)

| Option | Description | Default |
| --- | --- | --- |
| **Card title** | `File name`, `First heading (fallback: first line)`, `Date created`, or `None` | `File name` |
| **Show date & time** | Display a timestamp badge in the card header | Off |
| **Date source** | `Date created` (`ctime`) or `Date modified` (`mtime`) | `Date created` |
| **Date & time format** | Moment.js format string (e.g. `h:mm A`, `MMM D, YYYY · HH:mm`) | `MMM D, YYYY · HH:mm` |
| **Show properties & tags at bottom** | Render selected Bases properties and tags as rows below each card | Off |
| **Hide empty properties** | Omit empty property rows from the bottom footer | On |
| **Show inline editor properties** | Show Obsidian's native YAML properties block inside each card's editor | Off |

## Example: Embedded in a Daily Note

````markdown
```base
filters:
  and:
    - file.inFolder("00 – Stream")
    - file.name.startsWith("20261221")
views:
  - type: stream
    name: Today's Stream
    titleSource: firstHeader
    showDate: true
    dateSource: ctime
    dateFormat: "h:mm A"
    showBottomProperties: true
    hideEmptyProperties: true
    order:
      - mood
      - project
      - source
      - file.tags
    sort:
      - property: file.ctime
        direction: ASC
```
````

## Installation

Requires Obsidian **v1.10.2** or later with the **Bases** core plugin enabled.

### From GitHub Releases

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/hanswug/obsidian-bases-stream/releases/latest).
2. Place them in `<Vault>/.obsidian/plugins/bases-stream/`.
3. Reload Obsidian and enable **Stream for Bases** in **Settings → Community plugins**.

### Install via BRAT

Add `https://github.com/hanswug/obsidian-bases-stream` in [BRAT](https://github.com/TfTHacker/obsidian42-brat) (**Add beta plugin**).

### Build from source

```bash
npm install
npm run build
```

Then copy `main.js`, `manifest.json`, and `styles.css` into `<Vault>/.obsidian/plugins/bases-stream/`.

## Credits & License

MIT License. Forked from [edrickleong/obsidian-feed-bases](https://github.com/edrickleong/obsidian-feed-bases).

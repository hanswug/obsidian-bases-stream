# Stream for Bases

Adds an editable **Stream** view to [Obsidian Bases](https://help.obsidian.md/bases) for browsing, grouping, filtering, sorting, and editing notes inline — ideal for daily streams, fleeting notes, journals, and logs.

![Stream for Bases embedded in a Daily Note](docs/stream-daily-note.png)

## Features

- **Fast click-to-edit (plus Always live mode)** — Renders crisp, lightweight Obsidian Markdown previews at rest (fast on large streams and mobile, with clickable links and tags), then seamlessly mounts a live CodeMirror editor on click and saves automatically on blur or `Esc`.
- **Customizable card titles without duplication** — Choose **File name**, **First heading** (with automatic fallback to a cleaned, cropped first line that updates live as you edit, while hiding the duplicate leading heading at rest), **Date created**, or **None** (with a subtle hover-only `↗` open-note button).
- **Opt-in date & time** — Display created or live-updating modified timestamps flush-aligned in the card header with any Moment.js format (e.g. `h:mm A`, `HH:mm`, `MMM D, YYYY · HH:mm`).
- **Bottom properties & tags** — Opt-in footer driven directly by the native Bases **Properties** toolbar, available in **Compact inline** or structured **Rows** layouts, rendering clickable tags, wikilinks, URLs, checkboxes, dates, and formulas natively.
- **Full native Bases Sort, Filter & Group** — Preserves Obsidian Bases's built-in **Sort**, **Filter**, **Search**, and **Group** toolbars, complete with collapsible group sections and entry count pills.
- **Tight shrink-to-fit vertical sizing** — Cards align flush with Daily Note prose when embedded (and center comfortably when opened standalone), with compact empty states and zero dead blank lines around hidden frontmatter.

## Native Grouping & Light/Dark Support

Use the native Bases **Group** toolbar to organize your stream into collapsible sections (shown here in Light mode grouped by `mood`):

![Stream for Bases grouped by property in Light mode](docs/stream-grouped.png)

## View Options

Open the view selector in any Base toolbar and click the chevron next to your Stream view to configure it:

![Stream for Bases view configuration options](docs/stream-options.png)

| Option | Description | Default |
| --- | --- | --- |
| **Card title** | `File name`, `First heading (fallback: first line)`, `Date created`, or `None` | `File name` |
| **Show date & time** | Display a timestamp badge in the card header | Off |
| **Date source** | `Date created` (`ctime`) or `Date modified` (`mtime`) | `Date created` |
| **Date & time format** | Moment.js format string (e.g. `h:mm A`, `MMM D, YYYY · HH:mm`) | `MMM D, YYYY · HH:mm` |
| **Show properties & tags at bottom** | Render selected Bases properties and tags below each card | Off |
| **Properties layout** | `Compact inline` metadata strip or 2-column `Rows` | `Compact inline` |
| **Hide empty properties** | Omit empty property rows from the bottom footer | On |
| **Editing mode** | `Click to edit` (lightweight preview → live editor on click) or `Always live` | `Click to edit` |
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
    propertiesLayout: compact
    hideEmptyProperties: true
    editMode: clickToEdit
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

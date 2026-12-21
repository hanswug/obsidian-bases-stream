<div align="center">

# Stream for Bases

**An editable, local-first note stream for [Obsidian Bases](https://help.obsidian.md/bases).**  
Not another cards grid — no gimmicks, just a Bases view. A single-column stream of full, living posts for daily logs, fleeting thoughts, and visual journals, with rendered photos, native grouping, and Smart Titles that need **zero AI**.

<p>
  <a href="https://github.com/hanswug/obsidian-bases-stream/releases/latest"><img src="https://img.shields.io/github/v/release/hanswug/obsidian-bases-stream?style=flat-square&color=7c3aed&label=release" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/Obsidian-1.10.2%2B-483699?style=flat-square" alt="Obsidian 1.10.2+" />
  <img src="https://img.shields.io/badge/AI-none%20%C2%B7%20100%25%20local-2ea043?style=flat-square" alt="Zero AI, 100% local" />
  <img src="https://img.shields.io/badge/license-MIT-6b7280?style=flat-square" alt="MIT License" />
</p>

<br />

![Stream for Bases embedded in a Daily Note with Smart Titles, rendered photos, timestamps, and compact properties](https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-daily-note-dark.png)

</div>

---

## Smart Titles — No AI Required

Other tools reach for an LLM just to summarize or title a fleeting note. **Stream for Bases** solves it with pure local typography — instant, deterministic, offline, and zero echo:

| Note kind | Example | How Stream renders it |
| :--- | :--- | :--- |
| **Has a heading** (`#`–`######`) | `202612210112.md` starting with `## Rethinking fleeting notes…` | **Prominent post title** — duplicate heading automatically hidden at rest, editable the moment you click |
| **Named note, no heading** | `Local-first craft.md` | **Prominent post title** — respects standard Obsidian filenames with zero extra syntax |
| **Timestamp / ID / Untitled** | `202612210930.md`, `2026-12-21.md`, `Untitled 1.md` | **Quiet small ID** in the top corner — lets your fleeting thought or photo stand on its own without repeating line 1 |

You can also switch **Post title** anytime to `File name`, `First heading (fallback: first line)`, `Date created`, or `None`.

---

## Highlights

- **Rendered Markdown & Photos at Rest, Live Editor on Click** — Posts render with Obsidian's fast native preview (showing embedded photos, callouts, checklists, clickable wikilinks, and `#tags`) without spinning up a heavy editor per post. Click anywhere on a post to drop straight into Live Preview editing; changes save automatically on blur or `Esc`.
- **Native Bases Grouping, Sorting & Filtering** — Works seamlessly with Obsidian Bases's built-in **Group**, **Sort**, **Filter**, **Properties**, and **Search** toolbars, complete with collapsible hairline group sections and count pills.
- **Compact Inline or Row Footers** — Display any Bases properties and tags below each post as an airy inline strip (`Compact inline`) or structured 2-column `Rows`, with native clickable tags, links, dates, checkboxes, and formulas.
- **Tight Shrink-to-Fit Sizing & Optional Clamping** — Posts align flush with Daily Note prose when embedded and center cleanly at a comfortable reading width in standalone `.base` views, with zero dead blank lines around hidden frontmatter, compact empty states, and an optional **Clamp long posts** (`Short`, `Medium`, `Tall`) fade with a `Show more` / `Show less` toggle for long entries.
- **Light & Dark Native** — Built exclusively on Obsidian's semantic theme variables so it feels first-party in every theme.

---

## Native Grouping & Visual Captures

Group your stream by any property (`mood`, `project`, `date`, formulas) into collapsible sections — works identically in Dark and Light themes:

<p align="center">
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-grouped.png" alt="Stream for Bases grouped by mood in Light mode with Smart Titles and an embedded photo" width="100%" />
</p>

---

## Mobile Ready (iPhone & iPad)

Because resting posts use Obsidian's lightweight Markdown preview instead of mounting an editor per note, **Stream for Bases** stays fast and native on iOS and iPadOS — complete with touch-accessible open buttons, rendered photos, and native iOS view configuration sheets:

<p align="center">
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-iphone-smart.jpg" alt="Stream for Bases on iPhone showing Smart Titles" width="31%" />
  &nbsp;
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-iphone-photo.jpg" alt="Stream for Bases on iPhone with rendered photo and compact tags" width="31%" />
  &nbsp;
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-iphone-options.jpg" alt="Stream for Bases Configure view sheet on iPhone" width="31%" />
</p>

---

## View Options

Open the view menu in any Base toolbar and click the chevron next to your Stream view:

<p align="center">
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-options.png" alt="Stream for Bases Configure view options panel" width="100%" />
</p>

| Option | Description | Default |
| :--- | :--- | :--- |
| **Post title** | `Smart (heading, title, or quiet ID)`, `File name`, `First heading (fallback: first line)`, `Date created`, or `None` | `Smart` |
| **Show date & time** | Display a flush-right timestamp in the post header | Off |
| **Date source** | `Date created` (`ctime`) or live-updating `Date modified` (`mtime`) | `Date created` |
| **Date & time format** | Any Moment.js format string (e.g. `h:mm A`, `MMM D, YYYY · HH:mm`) | `MMM D, YYYY · HH:mm` |
| **Show properties & tags at bottom** | Render selected Bases properties and tags below each post | Off |
| **Properties layout** | `Compact inline` metadata strip or 2-column `Rows` | `Compact inline` |
| **Hide empty properties** | Omit empty properties from the footer | On |
| **Editing mode** | `Click to edit` (lightweight preview → live editor on click) or `Always live` | `Click to edit` |
| **Clamp long posts** | Softly fade tall posts (`Off`, `Short`, `Medium`, `Tall`) with a `Show more` / `Show less` toggle | `Off` |
| **Show inline editor properties** | Show Obsidian's native YAML properties widget inside each post's editor | Off |

---

## Quick Example: Embedded in a Daily Note

````markdown
```base
filters:
  and:
    - file.inFolder("00 – Stream")
    - file.ext == "md"
views:
  - type: stream
    name: Today's Stream
    titleSource: smart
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

---

## Installation

Requires Obsidian **v1.10.2** or later with the **Bases** core plugin enabled.

### From GitHub Releases

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/hanswug/obsidian-bases-stream/releases/latest).
2. Copy them into `<Vault>/.obsidian/plugins/bases-stream/`.
3. Reload Obsidian and enable **Stream for Bases** in **Settings → Community plugins**.

### Via BRAT

Add `https://github.com/hanswug/obsidian-bases-stream` in [BRAT](https://github.com/TfTHacker/obsidian42-brat) (**Add beta plugin**).

### Build from source

```bash
npm install
npm run build
```

Then copy `main.js`, `manifest.json`, and `styles.css` into `<Vault>/.obsidian/plugins/bases-stream/`.

---

## Philosophy & Under the Hood

One small view that does its job well and stays out of your way:

- **Zero clutter** — No gimmicks, no ribbon icons, no extra commands, no startup vault scans, no background intervals, no AI, and no network requests. Just one native Bases view.
- **Lightweight by default** — At rest, posts render through Obsidian's public `MarkdownRenderer` API, keeping large streams and mobile devices fast.
- **Honest about internals** — Live inline editing mounts an on-demand `WorkspaceLeaf` (`MarkdownView`) when you click a post, then saves and detaches it automatically on blur or `Esc`. The optional **Show inline editor properties** toggle relies on Obsidian's `--metadata-display-editing` CSS variable and mounts the live editor immediately so you can edit YAML right away.

---

## Credits & License

MIT License. Originally forked from [edrickleong/obsidian-feed-bases](https://github.com/edrickleong/obsidian-feed-bases).

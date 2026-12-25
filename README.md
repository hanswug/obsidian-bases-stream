<div align="center">

# Stream for Bases

**Read and edit the full content of your notes inside [Obsidian Bases](https://help.obsidian.md/bases).**

Built-in Bases views (Table, Cards, List) only show filenames and frontmatter properties — never what's actually written inside your notes. **Stream** renders the full Markdown body and photos of every matching note in one scrollable, click-to-edit feed. Like flipping through the pages of a book — or scrolling your own private timeline — except searchable, sortable, grouped, and filtered by Bases.

<p>
  <a href="https://github.com/hanswug/obsidian-bases-stream/releases/latest"><img src="https://img.shields.io/github/v/release/hanswug/obsidian-bases-stream?style=flat-square&color=7c3aed&label=release" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/Obsidian-1.10.2%2B-483699?style=flat-square" alt="Obsidian 1.10.2+" />
  <img src="https://img.shields.io/badge/AI-none%20%C2%B7%20100%25%20local-2ea043?style=flat-square" alt="Zero AI, 100% local" />
  <img src="https://img.shields.io/badge/license-MIT-6b7280?style=flat-square" alt="MIT License" />
</p>

<br />

![Stream for Bases annotated overview — native Bases toolbar, smart titles and timestamps, full click-to-edit note body, bottom properties and tags, and rendered photos](https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-hero-annotated.png)

</div>

---

## Why Stream?

Obsidian Bases is great at querying your vault, but if you want to **read** what's inside the matching notes, you have to click into each file one by one. Other plugins either truncate notes into short post-it previews or build an entire standalone app on top of your vault with heavy UI you didn't ask for.

**Stream for Bases** stays lightweight and native — just one more layout inside Bases:

- **Personal timeline / daily log ("tweeting to yourself")** — Jot down quick thoughts, quotes, meeting notes, or photos from phone or desktop all day, then embed today's Stream inside your Daily Note to read and review chronologically.
- **Recipe book** — Filter `#chocolate-cake` or `#weeknight` and read the actual ingredients and steps in one view, not just cover photos and prep times.
- **Study & course review** — Pull all of your Calculus notes from last semester into one continuous, editable study sheet.
- **Snippets, quotes & references** — Browse your most-used Python scripts, book highlights, or project logs in full, ready to copy or tweak inline.

---

## How It Works

1. Open any `.base` file or embedded `base` code block and switch the **Layout** to **Stream**.
2. **Fast at rest, editable on click** — Posts render through Obsidian's native Markdown preview (photos, callouts, checklists, clickable `[[wikilinks]]`, and `#tags`), keeping long streams and mobile fast. Click anywhere on a post to drop straight into Live Preview editing; press `Esc` or click away to save automatically.
3. **Just plain Markdown files** — Every post stays a normal `.md` note in your vault with zero proprietary syntax or lock-in.

---

## Smart Titles — No AI Required

Many notes in a stream don't have formal filenames — they might be unique timestamp IDs (`202612210930.md`), daily captures, or quick thoughts with a heading inside. Instead of calling an LLM to invent titles, **Stream** solves it locally with deterministic typography:

| Note kind | Example | How Stream renders it |
| :--- | :--- | :--- |
| **Has a heading** (`#`–`######`) | `202612210112.md` starting with `## Rethinking fleeting notes…` | **Prominent post title** — duplicate heading automatically hidden at rest, editable the moment you click |
| **Named note, no heading** | `Local-first craft.md` | **Prominent post title** — respects standard Obsidian filenames with zero extra syntax |
| **Timestamp / ID / Untitled** | `202612210930.md`, `2026-12-21.md`, `Untitled 1.md` | **Quiet small ID** in the top corner — lets your short thought or photo stand on its own without repeating line 1 |

You can also switch **Post title** anytime to `File name`, `First heading (fallback: first line)`, `Date created`, or `None`.

---

## Key Features

- **Native Bases Grouping, Sorting & Filtering** — Works seamlessly with Bases's built-in **Group**, **Sort**, **Filter**, **Properties**, and **Search** toolbars, with collapsible hairline group headers and count pills.
- **Optional Timestamps** — Show created (`ctime`) or modified (`mtime`) date/time in any Moment.js format (e.g. `h:mm A` for daily logs or `MMM D, YYYY · HH:mm` for multi-day views).
- **Bottom Properties & Tags** — Toggle any Bases properties or `#tags` to appear below each post as a `Compact inline` strip or 2-column `Rows`, with native clickable tags, links, checkboxes, and formulas.
- **Shrink-to-Fit Sizing & Optional Clamping** — Empty views collapse cleanly with no giant blank box, posts align flush with Daily Note prose when embedded, and **Clamp long posts** (`Short`, `Medium`, `Tall`) softly fades tall notes with a `Show more` / `Show less` toggle.
- **Light & Dark Native** — Built exclusively on Obsidian's semantic theme variables so it feels first-party in every theme.

---

## Native Grouping & Visual Captures

Group your stream by any property (`mood`, `project`, `type`, `date`, formulas) into collapsible sections — works identically in Dark and Light themes:

<p align="center">
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-grouped.png" alt="Stream for Bases grouped by mood in Light mode with Smart Titles and an embedded photo" width="100%" />
</p>

---

## Mobile Ready (iPhone & iPad)

Because resting posts use Obsidian's lightweight Markdown preview instead of mounting a full CodeMirror editor for every note at once, **Stream for Bases** stays fast and responsive on iOS and iPadOS — complete with touch-friendly open buttons, rendered photos, and native iOS view sheets:

<p align="center">
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-iphone-smart.jpg" alt="Stream for Bases on iPhone showing Smart Titles" width="31%" />
  &nbsp;
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-iphone-photo.jpg" alt="Stream for Bases on iPhone with rendered photo and compact tags" width="31%" />
  &nbsp;
  <img src="https://raw.githubusercontent.com/hanswug/obsidian-bases-stream/main/docs/stream-iphone-options.jpg" alt="Stream for Bases Configure view sheet on iPhone" width="31%" />
</p>

---

## Workflow Idea: A Frictionless Daily Stream

If you like the idea of capturing thoughts throughout the day without worrying about titles or folders, here's a simple setup that doesn't turn your vault into a mess:

1. Keep one inbox folder (e.g. `00 – Stream`) and capture notes with Obsidian's built-in **Unique note creator** using a lightweight template (`type`, `tags`, `source`).
2. Write whatever comes up — random thoughts, meeting notes, quotes, photos — from phone, iPad, or desktop, without pausing to invent a filename or file it away.
3. Embed a **Stream** view at the bottom of your Daily Note filtered to that day's entries. Review, edit, or fill in tags/properties at the end of the day (or on the weekend), and promote any note you want into its own permanent home later.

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

## Coming from Feed Bases?

**Stream for Bases** started as a fork of [edrickleong/obsidian-feed-bases](https://github.com/edrickleong/obsidian-feed-bases) (which hasn't been updated since late 2025) and grew into a ground-up rewrite focused on speed, native Bases support, and mobile usability. It uses its own plugin ID (`bases-stream`) and layout type (`stream`), so you can try it side by side without touching existing views.

| | Feed Bases (original) | Stream for Bases |
| :--- | :--- | :--- |
| **Engine & bundle** | React + `@tanstack/react-virtual`; mounts a live CodeMirror editor for every visible card | Zero runtime dependencies, native Obsidian DOM; fast `MarkdownRenderer` preview at rest, live editor mounted on demand and cleanly detached on blur/`Esc` |
| **Mobile (iOS / iPadOS)** | Heavy due to simultaneous live editors | Fast, touch-friendly, and native on iPhone & iPad |
| **Bases Grouping** | Not supported | Full native `Group` toolbar support with collapsible sections & count pills |
| **Bases Sorting** | Custom comparator that overrode Bases multi-sort & date sorting | Preserves full native Bases sorting (multi-sort, dates, formulas, custom properties) |
| **Post titles** | Filename only (`202612210930`) | **Smart Titles** (heading / title / quiet ID) + 4 other modes (`File name`, `First heading`, `Date created`, `None`) |
| **Timestamps** | Not available | Opt-in header timestamp (`ctime` or `mtime`) with custom Moment.js format |
| **Properties & tags** | Experimental inline YAML toggle only | Opt-in bottom footer (`Compact inline` or `Rows`) driven by Bases's **Properties** toolbar + inline editor option |
| **Vertical sizing** | Fixed 400px empty state; tall editor chrome | Shrinks tightly to fit content & empty states, plus optional **Clamp long posts** (`Show more` / `Show less`) |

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

MIT License. Originally forked from [edrickleong/obsidian-feed-bases](https://github.com/edrickleong/obsidian-feed-bases) by Edrick Leong.

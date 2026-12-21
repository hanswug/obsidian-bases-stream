import { App, BasesEntry, moment, NullValue, TFile, Value } from "obsidian";
import { DateSource } from "../types";

export const DEFAULT_DATE_FORMAT = "MMM D, YYYY · HH:mm";
const MAX_FALLBACK_LINE_LENGTH = 80;

/**
 * Strip YAML frontmatter from raw markdown text.
 */
export function stripFrontmatter(content: string): string {
  const match = content.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
  return match ? content.slice(match[0].length) : content;
}

/**
 * Prepare markdown body for preview rendering: strips frontmatter, optionally strips
 * a leading ATX heading (to avoid duplicating it right below the card title), and trims
 * empty leading/trailing lines.
 */
export function preparePreviewMarkdown(
  raw: string,
  stripDuplicateLeadingHeading: boolean,
): { markdown: string; isEmpty: boolean; strippedHeading: boolean } {
  const body = stripFrontmatter(raw);
  const lines = body.split(/\r?\n/);

  let startIdx = 0;
  while (startIdx < lines.length && lines[startIdx].trim().length === 0) {
    startIdx++;
  }

  let strippedHeading = false;
  if (
    stripDuplicateLeadingHeading &&
    startIdx < lines.length &&
    /^#{1,6}\s+\S/.test(lines[startIdx].trim())
  ) {
    startIdx++;
    strippedHeading = true;
    while (startIdx < lines.length && lines[startIdx].trim().length === 0) {
      startIdx++;
    }
  }

  let endIdx = lines.length - 1;
  while (endIdx >= startIdx && lines[endIdx].trim().length === 0) {
    endIdx--;
  }

  if (startIdx > endIdx) {
    return { markdown: "", isEmpty: !strippedHeading, strippedHeading };
  }

  const markdown = lines.slice(startIdx, endIdx + 1).join("\n");
  return { markdown, isEmpty: false, strippedHeading };
}

/**
 * Clean common markdown syntax from a single line so it reads cleanly as a card title.
 */
export function cleanMarkdownLine(line: string): string {
  let cleaned = line.trim();
  // Remove leading heading hashes, blockquote markers, list bullets, and task checkboxes
  cleaned = cleaned.replace(/^#{1,6}\s+/, "");
  cleaned = cleaned.replace(/^>\s*/, "");
  cleaned = cleaned.replace(/^[-*+]\s+\[[ xX]\]\s+/, "");
  cleaned = cleaned.replace(/^[-*+]\s+/, "");
  cleaned = cleaned.replace(/^\d+\.\s+/, "");
  // Convert embeds and wikilinks: ![[target|alias]] or [[target|alias]] -> alias/target
  cleaned = cleaned.replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2");
  cleaned = cleaned.replace(/!?\[\[([^\]]+)\]\]/g, "$1");
  // Convert markdown links: [text](url) -> text
  cleaned = cleaned.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");
  // Strip inline formatting markers
  cleaned = cleaned.replace(/(\*\*|__|~~|`)/g, "");
  cleaned = cleaned.replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|$)/g, "$1$2");
  return cleaned.trim();
}

/**
 * Truncate text to a maximum length, preferring a word boundary.
 */
function cropText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const slice = text.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

/**
 * Synchronously resolve the first heading from Obsidian's metadata cache if available.
 */
export function getCachedFirstHeading(app: App, file: TFile): string | null {
  const cache = app.metadataCache.getFileCache(file);
  const firstHeading = cache?.headings?.[0]?.heading?.trim();
  if (!firstHeading) return null;
  const cleaned = cleanMarkdownLine(firstHeading);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Returns true if a filename looks like an auto-generated ID, date/timestamp,
 * or default "Untitled" name rather than an authored note title.
 */
export function isQuietFileName(basename: string): boolean {
  const trimmed = basename.trim();
  if (!trimmed) return true;
  if (/^Untitled(\s+\d+)?$/i.test(trimmed)) return true;
  if (/^[\d\s._-]+$/.test(trimmed)) return true;
  if (/^\d{4}[-._]?\d{2}[-._]?\d{2}[T\s_-]?\d{0,6}([-._:]\d{2})*$/i.test(trimmed)) {
    return true;
  }
  return false;
}

export interface SmartTitleResult {
  text: string;
  isQuiet: boolean;
}

/**
 * Synchronously resolve a Smart card title using Obsidian's metadata cache:
 * 1. First heading (prominent)
 * 2. Meaningful filename (prominent)
 * 3. Timestamp / ID / Untitled filename (small & muted, noot-style)
 */
export function getCachedSmartTitle(app: App, file: TFile): SmartTitleResult {
  const cachedHeading = getCachedFirstHeading(app, file);
  if (cachedHeading) {
    return { text: cachedHeading, isQuiet: false };
  }
  return {
    text: file.basename,
    isQuiet: isQuietFileName(file.basename),
  };
}

/**
 * Resolve a Smart card title, reading the file if metadataCache hasn't indexed a heading yet.
 */
export async function resolveSmartTitle(
  app: App,
  file: TFile,
): Promise<SmartTitleResult> {
  const cachedHeading = getCachedFirstHeading(app, file);
  if (cachedHeading) {
    return { text: cachedHeading, isQuiet: false };
  }

  try {
    const raw = await app.vault.cachedRead(file);
    const body = stripFrontmatter(raw);
    for (const line of body.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed.length === 0) continue;
      if (/^#{1,6}\s+\S/.test(trimmed)) {
        const cleaned = cleanMarkdownLine(trimmed);
        if (cleaned.length > 0) {
          return { text: cleaned, isQuiet: false };
        }
      }
      break;
    }
  } catch (err) {
    console.error("Failed to read file for smart title:", file.path, err);
  }

  return {
    text: file.basename,
    isQuiet: isQuietFileName(file.basename),
  };
}

/**
 * Resolve the first heading or fallback to the cropped first non-empty body line.
 * Falls back to the file basename if the note has no body text.
 */
export async function resolveFirstHeaderOrLine(
  app: App,
  file: TFile,
): Promise<string> {
  const cachedHeading = getCachedFirstHeading(app, file);
  if (cachedHeading) {
    return cachedHeading;
  }

  try {
    const raw = await app.vault.cachedRead(file);
    const body = stripFrontmatter(raw);
    const lines = body.split(/\r?\n/);

    for (const line of lines) {
      const cleaned = cleanMarkdownLine(line);
      if (cleaned.length > 0) {
        return cropText(cleaned, MAX_FALLBACK_LINE_LENGTH);
      }
    }
  } catch (err) {
    console.error("Failed to read file for title resolution:", file.path, err);
  }

  return file.basename;
}

/**
 * Format a file's created or modified timestamp using Obsidian's bundled moment.js.
 */
export function formatEntryDate(
  file: TFile,
  source: DateSource,
  format: string,
): string {
  const timestamp = source === "mtime" ? file.stat.mtime : file.stat.ctime;
  const effectiveFormat = format.trim() || DEFAULT_DATE_FORMAT;
  return moment.unix(timestamp / 1000).format(effectiveFormat);
}

/**
 * Determine whether a Bases Value should be considered empty for display purposes.
 * Preserves falsy-but-meaningful values like boolean `false` or number `0`.
 */
export function isEmptyBasesValue(value: Value | null): boolean {
  if (value === null || value === undefined) return true;
  if (value instanceof NullValue) return true;
  const str = value.toString().trim();
  return str.length === 0 || str === "null" || str === "undefined";
}

/**
 * Safely retrieve a BasesEntry property value without throwing.
 */
export function safeGetEntryValue(
  entry: BasesEntry,
  propId: `${"note" | "formula" | "file"}.${string}`,
): Value | null {
  try {
    return entry.getValue(propId);
  } catch {
    return null;
  }
}

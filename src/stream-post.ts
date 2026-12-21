import {
  App,
  BasesEntry,
  Component,
  MarkdownRenderer,
  MarkdownView,
  setIcon,
  Value,
  WorkspaceLeaf,
} from "obsidian";
import {
  ClampHeight,
  PropertyColumn,
  StreamViewOptions,
} from "./types";
import {
  formatEntryDate,
  getCachedFirstHeading,
  getCachedSmartTitle,
  isEmptyBasesValue,
  preparePreviewMarkdown,
  resolveFirstHeaderOrLine,
  resolveSmartTitle,
  safeGetEntryValue,
} from "./utils/entry-helpers";

const CLAMP_HEIGHT_PX: Record<ClampHeight, number | null> = {
  none: null,
  short: 160,
  medium: 280,
  tall: 440,
};

export interface StreamPostCallbacks {
  onOpen: (entry: BasesEntry, isModEvent: boolean) => void;
  onContextMenu: (evt: MouseEvent, entry: BasesEntry) => void;
}

/**
 * Pure Obsidian Component rendering a single Stream post.
 * Uses lightweight MarkdownRenderer at rest and mounts an on-demand
 * WorkspaceLeaf MarkdownView when clicked (or immediately in Always live mode).
 */
export class StreamPost extends Component {
  readonly el: HTMLElement;

  private app: App;
  private entry: BasesEntry;
  private options: StreamViewOptions;
  private properties: PropertyColumn[];
  private callbacks: StreamPostCallbacks;

  private isEditing = false;
  private expanded = false;
  private isOverflowing = false;
  private renderToken = 0;

  private headerEl: HTMLElement | null = null;
  private titleEl: HTMLAnchorElement | null = null;
  private dateEl: HTMLSpanElement | null = null;
  private contentEl: HTMLElement;
  private propertiesEl: HTMLElement | null = null;

  private previewBodyEl: HTMLElement | null = null;
  private clampToggleEl: HTMLButtonElement | null = null;
  private emptyPlaceholderEl: HTMLElement | null = null;
  private previewChild: Component | null = null;
  private previewResizeObserver: ResizeObserver | null = null;

  private activeLeaf: WorkspaceLeaf | null = null;
  private activeView: MarkdownView | null = null;
  private editorStyleObserver: MutationObserver | null = null;
  private blurTimer: number | null = null;

  constructor(
    parentEl: HTMLElement,
    app: App,
    entry: BasesEntry,
    options: StreamViewOptions,
    properties: PropertyColumn[],
    callbacks: StreamPostCallbacks,
  ) {
    super();
    this.app = app;
    this.entry = entry;
    this.options = options;
    this.properties = properties;
    this.callbacks = callbacks;

    this.el = parentEl.createDiv({ cls: "bases-feed-entry" });
    this.contentEl = this.el.createDiv({ cls: "bases-feed-entry-content" });
  }

  onload(): void {
    this.registerDomEvent(this.el, "contextmenu", (evt: MouseEvent) => {
      this.callbacks.onContextMenu(evt, this.entry);
    });

    this.registerDomEvent(this.el, "focusin", () => {
      this.clearBlurTimer();
    });

    this.registerDomEvent(this.el, "focusout", (evt: FocusEvent) => {
      this.handleFocusOut(evt);
    });

    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        if (file.path === this.entry.file.path) {
          void this.refreshTitle();
        }
      }),
    );

    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file.path !== this.entry.file.path) return;
        void this.refreshTitle();
        this.refreshDate();
        if (!this.shouldMountLiveEditor()) {
          void this.renderPreviewContent();
        }
      }),
    );

    this.renderHeader();
    this.renderBody();
    this.renderProperties();
  }

  onunload(): void {
    this.clearBlurTimer();
    this.teardownPreview();
    this.teardownLiveEditor(true);
    this.el.remove();
  }

  /**
   * Update post data/options in place without disrupting an active live editor.
   */
  public update(
    entry: BasesEntry,
    options: StreamViewOptions,
    properties: PropertyColumn[],
  ): void {
    const prevOptions = this.options;
    const prevMountLive = this.shouldMountLiveEditor();

    this.entry = entry;
    this.options = options;
    this.properties = properties;

    if (prevOptions.clampHeight !== options.clampHeight) {
      this.expanded = false;
    }

    const nextMountLive = this.shouldMountLiveEditor();
    const titleOrDateChanged =
      prevOptions.titleSource !== options.titleSource ||
      prevOptions.showDate !== options.showDate ||
      prevOptions.dateSource !== options.dateSource ||
      prevOptions.dateFormat !== options.dateFormat;

    if (titleOrDateChanged) {
      this.renderHeader();
    } else {
      void this.refreshTitle();
      this.refreshDate();
    }

    if (prevMountLive !== nextMountLive) {
      this.renderBody();
    } else if (!nextMountLive) {
      const stripChanged =
        (prevOptions.titleSource === "firstHeader" ||
          prevOptions.titleSource === "smart") !==
        (options.titleSource === "firstHeader" ||
          options.titleSource === "smart");
      if (stripChanged) {
        void this.renderPreviewContent();
      } else if (prevOptions.clampHeight !== options.clampHeight) {
        this.measureOverflow();
        this.syncClampUI();
      }
    } else if (
      prevOptions.showInlineProperties !== options.showInlineProperties
    ) {
      this.syncInlinePropertiesClass();
    }

    this.renderProperties();
  }

  private shouldMountLiveEditor(): boolean {
    return (
      this.options.editMode === "alwaysLive" ||
      this.options.showInlineProperties ||
      this.isEditing
    );
  }

  private clearBlurTimer(): void {
    if (this.blurTimer !== null) {
      window.clearTimeout(this.blurTimer);
      this.blurTimer = null;
    }
  }

  private handleFocusOut(evt: FocusEvent): void {
    if (!this.isEditing || this.options.editMode !== "clickToEdit") return;
    const nextTarget = evt.relatedTarget as Node | null;
    if (nextTarget && this.el.contains(nextTarget)) return;

    this.clearBlurTimer();
    this.blurTimer = window.setTimeout(() => {
      this.blurTimer = null;
      const active = activeDocument.activeElement;
      if (active && this.el.contains(active)) return;
      if (activeDocument.querySelector(".suggestion-container, .menu")) return;
      this.exitEditMode();
    }, 120);
  }

  private enterEditMode(): void {
    if (this.isEditing) return;
    this.isEditing = true;
    this.el.addClass("is-editing");
    this.renderBody(true);
  }

  private exitEditMode(): void {
    if (!this.isEditing) return;
    this.isEditing = false;
    this.el.removeClass("is-editing");
    this.teardownLiveEditor(true);
    this.renderBody(false);
  }

  private triggerHover(evt: MouseEvent, targetEl: HTMLElement, linktext: string): void {
    this.app.workspace.trigger("hover-link", {
      event: evt,
      source: "bases",
      hoverParent: this.app.renderContext,
      targetEl,
      linktext,
      sourcePath: this.entry.file.path,
    });
  }

  private handleOpenClick(evt: MouseEvent): void {
    evt.preventDefault();
    evt.stopPropagation();
    this.callbacks.onOpen(this.entry, evt.ctrlKey || evt.metaKey);
  }

  private createOpenButton(parent: HTMLElement, floating: boolean): HTMLButtonElement {
    const btn = parent.createEl("button", {
      cls: floating
        ? "bases-feed-open-btn is-floating clickable-icon"
        : "bases-feed-open-btn clickable-icon",
      attr: { type: "button", "aria-label": "Open note" },
    });
    setIcon(btn, "arrow-up-right");
    btn.addEventListener("click", (evt) => this.handleOpenClick(evt));
    btn.addEventListener("mouseenter", (evt) =>
      this.triggerHover(evt, btn, this.entry.file.path),
    );
    return btn;
  }

  // ---------------------------------------------------------------------------
  // Header (Title + Date + Open Note button)
  // ---------------------------------------------------------------------------

  private renderHeader(): void {
    this.headerEl?.remove();
    this.headerEl = null;
    this.titleEl = null;
    this.dateEl = null;

    const showTitle = this.options.titleSource !== "none";
    const showDateBadge =
      this.options.showDate &&
      !(
        this.options.titleSource === "dateCreated" &&
        this.options.dateSource === "ctime"
      );

    if (!showTitle && !showDateBadge) {
      const floatingBtn = this.createOpenButton(this.el, true);
      this.el.insertBefore(floatingBtn, this.contentEl);
      this.headerEl = floatingBtn;
      return;
    }

    const header = createDiv({
      cls: showTitle
        ? "bases-feed-entry-header"
        : "bases-feed-entry-header is-date-only",
    });
    this.el.insertBefore(header, this.contentEl);
    this.headerEl = header;

    if (showTitle) {
      const titleLink = header.createEl("a", {
        cls: "bases-feed-entry-title",
        attr: { href: "#" },
      });
      titleLink.addEventListener("click", (evt) => this.handleOpenClick(evt));
      titleLink.addEventListener("mouseenter", (evt) =>
        this.triggerHover(evt, titleLink, this.entry.file.path),
      );
      this.titleEl = titleLink;
      this.applySyncTitle();
      void this.refreshTitle();
    }

    const meta = header.createDiv({ cls: "bases-feed-entry-meta" });
    if (showTitle) {
      this.createOpenButton(meta, false);
    }
    if (showDateBadge) {
      const dateSpan = meta.createSpan({
        cls: showTitle
          ? "bases-feed-entry-date"
          : "bases-feed-entry-date is-clickable",
      });
      if (!showTitle) {
        dateSpan.addEventListener("click", (evt) => this.handleOpenClick(evt));
        dateSpan.addEventListener("mouseenter", (evt) =>
          this.triggerHover(evt, dateSpan, this.entry.file.path),
        );
      }
      this.dateEl = dateSpan;
      this.refreshDate();
    }
    if (!showTitle) {
      this.createOpenButton(meta, false);
    }
  }

  private applyTitleState(text: string, isQuiet: boolean): void {
    if (!this.titleEl) return;
    this.titleEl.setText(text);
    this.titleEl.toggleClass("is-quiet", isQuiet);
    if (this.headerEl && this.options.titleSource !== "none") {
      this.headerEl.toggleClass("is-quiet-header", isQuiet);
    }
  }

  private applySyncTitle(): void {
    const src = this.options.titleSource;
    if (src === "none") return;
    if (src === "smart") {
      const res = getCachedSmartTitle(this.app, this.entry.file);
      this.applyTitleState(res.text, res.isQuiet);
    } else if (src === "firstHeader") {
      const heading = getCachedFirstHeading(this.app, this.entry.file);
      this.applyTitleState(heading ?? this.entry.file.basename, false);
    } else if (src === "dateCreated") {
      this.applyTitleState(
        formatEntryDate(this.entry.file, "ctime", this.options.dateFormat),
        false,
      );
    } else {
      this.applyTitleState(this.entry.file.basename, false);
    }
  }

  private async refreshTitle(): Promise<void> {
    if (!this.titleEl) return;
    const src = this.options.titleSource;
    if (src === "none") return;
    if (src === "fileName") {
      this.applyTitleState(this.entry.file.basename, false);
      return;
    }
    if (src === "dateCreated") {
      this.applyTitleState(
        formatEntryDate(this.entry.file, "ctime", this.options.dateFormat),
        false,
      );
      return;
    }
    if (src === "smart") {
      const res = await resolveSmartTitle(this.app, this.entry.file);
      this.applyTitleState(res.text, res.isQuiet);
      return;
    }
    const title = await resolveFirstHeaderOrLine(this.app, this.entry.file);
    this.applyTitleState(title, false);
  }

  private refreshDate(): void {
    if (!this.dateEl) return;
    this.dateEl.setText(
      formatEntryDate(
        this.entry.file,
        this.options.dateSource,
        this.options.dateFormat,
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // Body: Lightweight Markdown Preview OR Live CodeMirror Editor
  // ---------------------------------------------------------------------------

  private renderBody(autoFocus = false): void {
    this.teardownPreview();
    this.teardownLiveEditor(false);
    this.contentEl.empty();

    if (this.shouldMountLiveEditor()) {
      this.mountLiveEditor(autoFocus);
    } else {
      this.mountPreview();
    }
  }

  private teardownPreview(): void {
    this.renderToken++;
    this.previewResizeObserver?.disconnect();
    this.previewResizeObserver = null;
    if (this.previewChild) {
      this.removeChild(this.previewChild);
      this.previewChild = null;
    }
    this.previewBodyEl = null;
    this.clampToggleEl = null;
    this.emptyPlaceholderEl = null;
  }

  private mountPreview(): void {
    const previewWrap = this.contentEl.createDiv({
      cls: "bases-feed-entry-preview markdown-rendered",
    });

    previewWrap.addEventListener("click", (evt) => this.handlePreviewClick(evt));
    previewWrap.addEventListener("mouseover", (evt) =>
      this.handlePreviewMouseOver(evt),
    );

    this.previewBodyEl = previewWrap.createDiv({
      cls: "bases-feed-preview-body",
    });

    this.clampToggleEl = previewWrap.createEl("button", {
      cls: "bases-feed-clamp-toggle is-hidden",
      text: "Show more",
      attr: { type: "button" },
    });
    this.clampToggleEl.addEventListener("click", (evt) => {
      evt.preventDefault();
      evt.stopPropagation();
      this.expanded = !this.expanded;
      this.syncClampUI();
    });

    this.emptyPlaceholderEl = previewWrap.createDiv({
      cls: "bases-feed-empty-note-placeholder is-hidden",
      text: "Empty note — click to write…",
    });

    this.previewResizeObserver = new ResizeObserver(() => {
      this.measureOverflow();
      this.syncClampUI();
    });
    this.previewResizeObserver.observe(this.previewBodyEl);

    void this.renderPreviewContent();
  }

  private async renderPreviewContent(): Promise<void> {
    const bodyEl = this.previewBodyEl;
    if (!bodyEl) return;

    const token = ++this.renderToken;
    const stripLeadingHeading =
      this.options.titleSource === "firstHeader" ||
      this.options.titleSource === "smart";

    try {
      const raw = await this.app.vault.cachedRead(this.entry.file);
      if (token !== this.renderToken || !this.previewBodyEl) return;

      const { markdown, isEmpty, strippedHeading } = preparePreviewMarkdown(
        raw,
        stripLeadingHeading,
      );

      if (this.previewChild) {
        this.removeChild(this.previewChild);
      }
      this.previewChild = new Component();
      this.addChild(this.previewChild);
      bodyEl.empty();

      if (markdown.length === 0) {
        bodyEl.addClass("is-hidden");
        this.emptyPlaceholderEl?.toggleClass(
          "is-hidden",
          !(isEmpty && !strippedHeading),
        );
        this.isOverflowing = false;
        this.syncClampUI();
        return;
      }

      bodyEl.removeClass("is-hidden");
      this.emptyPlaceholderEl?.addClass("is-hidden");

      await MarkdownRenderer.render(
        this.app,
        markdown,
        bodyEl,
        this.entry.file.path,
        this.previewChild,
      );

      if (token !== this.renderToken) return;
      window.requestAnimationFrame(() => {
        if (token !== this.renderToken) return;
        this.measureOverflow();
        this.syncClampUI();
      });
    } catch (err) {
      console.error("Failed to render stream preview:", this.entry.file.path, err);
    }
  }

  private measureOverflow(): void {
    const el = this.previewBodyEl;
    const maxHeightPx = CLAMP_HEIGHT_PX[this.options.clampHeight];
    if (!el || maxHeightPx === null || el.hasClass("is-hidden")) {
      this.isOverflowing = false;
      return;
    }
    this.isOverflowing = el.scrollHeight > maxHeightPx + 8;
  }

  private syncClampUI(): void {
    const el = this.previewBodyEl;
    const btn = this.clampToggleEl;
    if (!el || !btn) return;

    const clamp = this.options.clampHeight;
    const isClamped = clamp !== "none" && this.isOverflowing && !this.expanded;
    const showToggle = clamp !== "none" && this.isOverflowing;

    el.toggleClass("is-clamped", isClamped);
    el.toggleClass("is-clamp-short", isClamped && clamp === "short");
    el.toggleClass("is-clamp-medium", isClamped && clamp === "medium");
    el.toggleClass("is-clamp-tall", isClamped && clamp === "tall");

    btn.toggleClass("is-hidden", !showToggle);
    btn.setText(this.expanded ? "Show less" : "Show more");
  }

  private handlePreviewClick(evt: MouseEvent): void {
    const target = evt.target as HTMLElement | null;
    if (!target) return;

    const internalLink = target.closest<HTMLElement>("a.internal-link");
    if (internalLink) {
      evt.preventDefault();
      evt.stopPropagation();
      const href =
        internalLink.getAttribute("data-href") ??
        internalLink.getAttribute("href") ??
        "";
      if (href) {
        void this.app.workspace.openLinkText(
          href,
          this.entry.file.path,
          evt.metaKey || evt.ctrlKey,
        );
      }
      return;
    }

    if (target.closest<HTMLAnchorElement>("a.external-link")) {
      evt.stopPropagation();
      return;
    }

    const tagLink = target.closest<HTMLAnchorElement>("a.tag");
    if (tagLink) {
      evt.preventDefault();
      evt.stopPropagation();
      const tagText = tagLink.textContent?.trim();
      if (tagText) {
        const searchPlugin = (
          this.app as unknown as {
            internalPlugins?: {
              getPluginById?: (id: string) => {
                instance?: { openGlobalSearch?: (query: string) => void };
              };
            };
          }
        ).internalPlugins?.getPluginById?.("global-search");
        searchPlugin?.instance?.openGlobalSearch?.(`tag:${tagText}`);
      }
      return;
    }

    const selection = activeWindow.getSelection();
    if (selection && !selection.isCollapsed && selection.toString().length > 0) {
      return;
    }

    this.enterEditMode();
  }

  private handlePreviewMouseOver(evt: MouseEvent): void {
    const target = evt.target as HTMLElement | null;
    const internalLink = target?.closest<HTMLElement>("a.internal-link");
    if (!internalLink) return;
    const href =
      internalLink.getAttribute("data-href") ??
      internalLink.getAttribute("href") ??
      "";
    if (!href) return;
    this.triggerHover(evt, internalLink, href);
  }

  private syncInlinePropertiesClass(): void {
    const editorEl = this.contentEl.querySelector<HTMLElement>(
      ".bases-feed-entry-editor",
    );
    editorEl?.toggleClass(
      "show-inline-properties",
      this.options.showInlineProperties,
    );
  }

  private mountLiveEditor(autoFocus: boolean): void {
    const editorHost = this.contentEl.createDiv({
      cls: this.options.showInlineProperties
        ? "bases-feed-entry-editor show-inline-properties"
        : "bases-feed-entry-editor",
    });

    const canExitOnEscape =
      this.options.editMode === "clickToEdit" &&
      !this.options.showInlineProperties;

    editorHost.addEventListener("keydown", (evt: KeyboardEvent) => {
      if (!canExitOnEscape || evt.key !== "Escape") return;
      if (activeDocument.querySelector(".suggestion-container, .menu")) return;
      evt.preventDefault();
      evt.stopPropagation();
      this.exitEditMode();
    });

    const LeafCtor = WorkspaceLeaf as unknown as new (app: App) => WorkspaceLeaf;
    const leaf = new LeafCtor(this.app);
    this.activeLeaf = leaf;

    void (async () => {
      try {
        await leaf.openFile(this.entry.file, {
          state: { mode: "source", source: false },
        });
        if (this.activeLeaf !== leaf) {
          try {
            leaf.detach();
          } catch {
            // ignore cleanup errors
          }
          return;
        }

        const view = leaf.view;
        if (!(view instanceof MarkdownView)) {
          editorHost.empty();
          editorHost.createDiv({
            cls: "bases-feed-error",
            text: "Failed to load Markdown editor",
          });
          return;
        }

        this.activeView = view;
        editorHost.replaceChildren(view.containerEl);

        // Strip CodeMirror's inline scroll-past-end padding-bottom without CSS !important
        const cmContent = view.containerEl.querySelector<HTMLElement>(".cm-content");
        if (cmContent) {
          const stripPadding = () => {
            if (cmContent.style.getPropertyValue("padding-bottom")) {
              cmContent.style.removeProperty("padding-bottom");
            }
          };
          stripPadding();
          const observer = new MutationObserver(stripPadding);
          observer.observe(cmContent, {
            attributes: true,
            attributeFilter: ["style"],
          });
          this.editorStyleObserver = observer;
        }

        if (autoFocus) {
          window.requestAnimationFrame(() => {
            if (this.activeView === view) {
              view.editor?.focus();
            }
          });
        }
      } catch (err) {
        if (this.activeLeaf === leaf) {
          console.error("Error setting up editor:", err);
        }
      }
    })();
  }

  private teardownLiveEditor(saveFirst: boolean): void {
    this.editorStyleObserver?.disconnect();
    this.editorStyleObserver = null;

    const leaf = this.activeLeaf;
    const view = this.activeView;
    this.activeLeaf = null;
    this.activeView = null;

    if (!leaf) return;

    void (async () => {
      try {
        if (saveFirst && view) {
          await view.save();
        }
      } catch {
        // ignore save errors during teardown
      } finally {
        try {
          leaf.detach();
        } catch {
          // ignore detach errors
        }
      }
    })();
  }

  // ---------------------------------------------------------------------------
  // Bottom Properties & Tags (Compact Inline & Rows)
  // ---------------------------------------------------------------------------

  private renderProperties(): void {
    this.propertiesEl?.remove();
    this.propertiesEl = null;

    if (!this.options.showBottomProperties || this.properties.length === 0) {
      return;
    }

    const rows: { id: string; displayName: string; value: Value | null }[] = [];
    for (const prop of this.properties) {
      const value = safeGetEntryValue(this.entry, prop.id);
      if (this.options.hideEmptyProperties && isEmptyBasesValue(value)) {
        continue;
      }
      rows.push({ id: prop.id, displayName: prop.displayName, value });
    }

    if (rows.length === 0) return;

    const isCompact = this.options.propertiesLayout === "compact";
    const footer = this.el.createDiv({
      cls: isCompact
        ? "bases-feed-entry-properties is-compact"
        : "bases-feed-entry-properties is-rows",
    });
    this.propertiesEl = footer;

    for (const row of rows) {
      const rowEl = footer.createDiv({ cls: "bases-feed-prop-row" });
      const hideKeyInCompact = isCompact && row.id === "file.tags";
      if (!hideKeyInCompact) {
        rowEl.createSpan({
          cls: "bases-feed-prop-key",
          text: row.displayName,
        });
      }

      const valEl = rowEl.createDiv({ cls: "bases-feed-prop-value" });
      if (isEmptyBasesValue(row.value)) {
        valEl.createSpan({ cls: "bases-feed-prop-empty", text: "—" });
      } else {
        try {
          row.value!.renderTo(valEl, this.app.renderContext);
        } catch {
          valEl.setText(row.value!.toString());
        }
      }
    }
  }
}

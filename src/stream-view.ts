import {
  BasesEntry,
  BasesView,
  Menu,
  QueryController,
  setIcon,
} from "obsidian";
import { StreamPost, StreamPostCallbacks } from "./stream-post";
import {
  ClampHeight,
  DateSource,
  EditMode,
  PropertiesLayout,
  PropertyColumn,
  StreamGroup,
  StreamViewOptions,
  TitleSource,
} from "./types";
import { DEFAULT_DATE_FORMAT } from "./utils/entry-helpers";

export const StreamViewType = "stream";

export class StreamView extends BasesView {
  type = StreamViewType;
  scrollEl: HTMLElement;
  containerEl: HTMLElement;

  private posts = new Map<string, StreamPost>();
  private collapsedGroups = new Set<string>();
  private callbacks: StreamPostCallbacks;

  constructor(controller: QueryController, scrollEl: HTMLElement) {
    super(controller);
    this.scrollEl = scrollEl;
    this.containerEl = scrollEl.createDiv({
      cls: "bases-feed-container is-loading",
      attr: { tabIndex: 0 },
    });

    this.callbacks = {
      onOpen: (entry: BasesEntry, isModEvent: boolean) => {
        this.app.workspace
          .openLinkText(entry.file.path, "", isModEvent)
          .catch((err) => {
            console.error("Failed to open link:", err);
          });
      },
      onContextMenu: (evt: MouseEvent, entry: BasesEntry) => {
        evt.preventDefault();
        this.showEntryContextMenu(evt, entry);
      },
    };
  }

  onload(): void {
    // Lifecycle managed via Component children
  }

  onunload(): void {
    this.clearAllPosts();
    this.collapsedGroups.clear();
  }

  onResize(): void {
    // Layout adapts automatically via CSS and ResizeObserver
  }

  public focus(): void {
    this.containerEl.focus({ preventScroll: true });
  }

  public onDataUpdated(): void {
    this.containerEl.removeClass("is-loading");
    this.renderStream();
  }

  private clearAllPosts(): void {
    for (const post of this.posts.values()) {
      this.removeChild(post);
    }
    this.posts.clear();
  }

  private getViewOptions(): StreamViewOptions {
    const titleSource =
      (this.config.get("titleSource") as TitleSource | undefined) ?? "smart";
    const showDate =
      (this.config.get("showDate") as boolean | undefined) ?? false;
    const dateSource =
      (this.config.get("dateSource") as DateSource | undefined) ?? "ctime";
    const dateFormat =
      (this.config.get("dateFormat") as string | undefined) ??
      DEFAULT_DATE_FORMAT;
    const showBottomProperties =
      (this.config.get("showBottomProperties") as boolean | undefined) ?? false;
    const propertiesLayout =
      (this.config.get("propertiesLayout") as PropertiesLayout | undefined) ??
      "compact";
    const hideEmptyProperties =
      (this.config.get("hideEmptyProperties") as boolean | undefined) ?? true;
    const editMode =
      (this.config.get("editMode") as EditMode | undefined) ?? "clickToEdit";
    const clampHeight =
      (this.config.get("clampHeight") as ClampHeight | undefined) ?? "none";
    const showInlineProperties =
      (this.config.get("showInlineProperties") as boolean | undefined) ?? false;

    return {
      titleSource,
      showDate,
      dateSource,
      dateFormat,
      showBottomProperties,
      propertiesLayout,
      hideEmptyProperties,
      editMode,
      clampHeight,
      showInlineProperties,
    };
  }

  private getVisibleProperties(): PropertyColumn[] {
    const order = this.config.getOrder();
    return order.map((id) => ({
      id,
      displayName: this.config.getDisplayName(id),
    }));
  }

  private renderStream(): void {
    if (!this.data) {
      this.clearAllPosts();
      this.containerEl.empty();
      this.containerEl.createDiv({
        cls: "bases-feed-empty",
        text: "No notes to display",
      });
      return;
    }

    const rawGroups = this.data.groupedData ?? [];
    const mdGroups: StreamGroup[] = [];
    for (let i = 0; i < rawGroups.length; i++) {
      const g = rawGroups[i];
      const mdEntries = g.entries.filter(
        (entry) => entry.file.extension === "md",
      );
      if (mdEntries.length === 0) continue;
      const hasKey = g.hasKey();
      const keyStr = hasKey && g.key ? g.key.toString() : "__empty__";
      mdGroups.push({
        id: `${i}:${keyStr}`,
        key: g.key ?? null,
        hasKey,
        entries: mdEntries,
      });
    }

    const isGrouped =
      rawGroups.length > 1 || rawGroups.some((g) => g.hasKey());
    const entries = this.data.data.filter(
      (entry) => entry.file.extension === "md",
    );

    const options = this.getViewOptions();
    const properties = this.getVisibleProperties();
    const isEmbedded = Boolean(
      this.scrollEl.closest(".internal-embed, .block-language-base"),
    );

    if (entries.length === 0) {
      this.clearAllPosts();
      this.containerEl.empty();
      const feedEl = this.containerEl.createDiv({
        cls: isEmbedded ? "bases-feed is-embedded" : "bases-feed is-standalone",
      });
      feedEl.createDiv({
        cls: "bases-feed-empty",
        text: "No notes to display",
      });
      return;
    }

    // Track active file paths so we can reuse existing StreamPost components
    // (preserving active live editors smoothly across Bases refreshes)
    const activePaths = new Set<string>();
    const mountPostInto = (listEl: HTMLElement, entry: BasesEntry) => {
      const path = entry.file.path;
      activePaths.add(path);
      const existing = this.posts.get(path);
      if (existing) {
        listEl.appendChild(existing.el);
        existing.update(entry, options, properties);
      } else {
        const post = new StreamPost(
          listEl,
          this.app,
          entry,
          options,
          properties,
          this.callbacks,
        );
        this.posts.set(path, post);
        this.addChild(post);
      }
    };

    // Build new feed wrapper detached, re-parenting live post nodes cleanly
    const feedEl = createDiv({
      cls: isEmbedded ? "bases-feed is-embedded" : "bases-feed is-standalone",
    });

    if (isGrouped) {
      const groupsEl = feedEl.createDiv({ cls: "bases-feed-groups" });
      for (const group of mdGroups) {
        const isCollapsed = this.collapsedGroups.has(group.id);
        const sectionEl = groupsEl.createEl("section", {
          cls: isCollapsed
            ? "bases-feed-group is-collapsed"
            : "bases-feed-group",
        });

        const headerBtn = sectionEl.createEl("button", {
          cls: "bases-feed-group-header",
          attr: {
            type: "button",
            "aria-expanded": String(!isCollapsed),
          },
        });

        const chevronEl = headerBtn.createSpan({
          cls: "bases-feed-group-chevron",
        });
        setIcon(chevronEl, "chevron-down");

        const labelEl = headerBtn.createDiv({ cls: "bases-feed-group-label" });
        if (!group.hasKey || !group.key) {
          labelEl.createSpan({
            cls: "bases-feed-group-empty-label",
            text: "None",
          });
        } else {
          try {
            group.key.renderTo(labelEl, this.app.renderContext);
          } catch {
            labelEl.setText(group.key.toString());
          }
        }

        headerBtn.createSpan({
          cls: "bases-feed-group-count",
          text: String(group.entries.length),
        });

        const listEl = sectionEl.createDiv({
          cls: isCollapsed ? "bases-feed-list is-hidden" : "bases-feed-list",
        });

        for (const entry of group.entries) {
          mountPostInto(listEl, entry);
        }

        headerBtn.addEventListener("click", () => {
          const nextCollapsed = !this.collapsedGroups.has(group.id);
          if (nextCollapsed) {
            this.collapsedGroups.add(group.id);
          } else {
            this.collapsedGroups.delete(group.id);
          }
          sectionEl.toggleClass("is-collapsed", nextCollapsed);
          listEl.toggleClass("is-hidden", nextCollapsed);
          headerBtn.setAttribute("aria-expanded", String(!nextCollapsed));
        });
      }
    } else {
      const listEl = feedEl.createDiv({ cls: "bases-feed-list" });
      for (const entry of entries) {
        mountPostInto(listEl, entry);
      }
    }

    // Remove posts that are no longer in the filtered result set
    for (const [path, post] of this.posts.entries()) {
      if (!activePaths.has(path)) {
        this.removeChild(post);
        this.posts.delete(path);
      }
    }

    this.containerEl.replaceChildren(feedEl);
  }

  private showEntryContextMenu(evt: MouseEvent, entry: BasesEntry): void {
    const menu = Menu.forEvent(evt);
    this.app.workspace.handleLinkContextMenu(menu, entry.file.path, "");
  }
}

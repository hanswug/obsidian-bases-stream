import {
  BasesEntry,
  BasesView,
  Menu,
  QueryController,
} from "obsidian";
import { StrictMode } from "react";
import { createRoot, Root } from "react-dom/client";
import { FeedReactView } from "./FeedReactView";
import { AppContext } from "./context";
import {
  DateSource,
  PropertyColumn,
  StreamViewOptions,
  TitleSource,
} from "./types";
import { DEFAULT_DATE_FORMAT } from "./utils/entry-helpers";

export const StreamViewType = "stream";

export class StreamView extends BasesView {
  type = StreamViewType;
  scrollEl: HTMLElement;
  containerEl: HTMLElement;
  root: Root | null = null;

  private entries: BasesEntry[] = [];

  constructor(controller: QueryController, scrollEl: HTMLElement) {
    super(controller);
    this.scrollEl = scrollEl;
    this.containerEl = scrollEl.createDiv({
      cls: "bases-feed-container is-loading",
      attr: { tabIndex: 0 },
    });
  }

  onload(): void {
    // React components handle their own lifecycle
  }

  onunload() {
    if (this.root) {
      this.root.unmount();
      this.root = null;
    }
    this.entries = [];
  }

  onResize(): void {
    // Layout adapts automatically via CSS and ResizeObserver
  }

  public focus(): void {
    this.containerEl.focus({ preventScroll: true });
  }

  public onDataUpdated(): void {
    this.containerEl.removeClass("is-loading");
    this.updateFeed();
  }

  private updateFeed(): void {
    if (!this.data) {
      this.root?.unmount();
      this.root = null;
      this.containerEl.empty();
      this.containerEl.createDiv("bases-feed-empty").textContent =
        "No notes to display";
      return;
    }

    // Preserve the exact order from BasesQueryResult.data, which is already sorted
    // by Obsidian Bases according to the user's Sort toolbar (all properties, multi-sort, ASC/DESC).
    this.entries = this.data.data.filter(
      (entry) => entry.file.extension === "md",
    );

    this.renderReactFeed();
  }

  private getViewOptions(): StreamViewOptions {
    const titleSource =
      (this.config.get("titleSource") as TitleSource | undefined) ?? "fileName";
    const showDate =
      (this.config.get("showDate") as boolean | undefined) ?? false;
    const dateSource =
      (this.config.get("dateSource") as DateSource | undefined) ?? "ctime";
    const dateFormat =
      (this.config.get("dateFormat") as string | undefined) ??
      DEFAULT_DATE_FORMAT;
    const showBottomProperties =
      (this.config.get("showBottomProperties") as boolean | undefined) ?? false;
    const hideEmptyProperties =
      (this.config.get("hideEmptyProperties") as boolean | undefined) ?? true;
    const showInlineProperties =
      (this.config.get("showInlineProperties") as boolean | undefined) ?? false;

    return {
      titleSource,
      showDate,
      dateSource,
      dateFormat,
      showBottomProperties,
      hideEmptyProperties,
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

  private renderReactFeed(): void {
    if (!this.root) {
      this.root = createRoot(this.containerEl);
    }

    const options = this.getViewOptions();
    const properties = this.getVisibleProperties();

    this.root.render(
      <StrictMode>
        <AppContext.Provider value={this.app}>
          <FeedReactView
            entries={this.entries}
            scrollElement={this.scrollEl}
            options={options}
            properties={properties}
            onEntryClick={(entry: BasesEntry, isModEvent: boolean) => {
              this.app.workspace
                .openLinkText(entry.file.path, "", isModEvent)
                .catch((err) => {
                  console.error("Failed to open link:", err);
                });
            }}
            onEntryContextMenu={(evt: React.MouseEvent, entry: BasesEntry) => {
              evt.preventDefault();
              this.showEntryContextMenu(evt.nativeEvent, entry);
            }}
          />
        </AppContext.Provider>
      </StrictMode>,
    );
  }

  private showEntryContextMenu(evt: MouseEvent, entry: BasesEntry): void {
    const file = entry.file;
    const menu = Menu.forEvent(evt);

    this.app.workspace.handleLinkContextMenu(menu, file.path, "");
  }
}

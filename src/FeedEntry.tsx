import { App, BasesEntry, MarkdownView, Value, WorkspaceLeaf } from "obsidian";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PropertyColumn, StreamViewOptions } from "./types";
import {
  formatEntryDate,
  getCachedFirstHeading,
  isEmptyBasesValue,
  resolveFirstHeaderOrLine,
  safeGetEntryValue,
} from "./utils/entry-helpers";

export interface FeedEntryProps {
  entry: BasesEntry;
  app: App;
  options: StreamViewOptions;
  properties: PropertyColumn[];
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: React.MouseEvent, entry: BasesEntry) => void;
  onHeightChange?: () => void;
}

const PropertyValueCell: React.FC<{ value: Value | null; app: App }> = ({
  value,
  app,
}) => {
  const cellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cellRef.current;
    if (!el) return;
    el.empty();

    if (isEmptyBasesValue(value)) {
      el.createSpan({ cls: "bases-feed-prop-empty", text: "—" });
      return;
    }

    try {
      value!.renderTo(el, app.renderContext);
    } catch {
      el.setText(value!.toString());
    }
  }, [value, app]);

  return <div ref={cellRef} className="bases-feed-prop-value" />;
};

export const FeedEntry: React.FC<FeedEntryProps> = ({
  entry,
  app,
  options,
  properties,
  onEntryClick,
  onEntryContextMenu,
  onHeightChange,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [resolvedTitle, setResolvedTitle] = useState<string>(() => {
    if (options.titleSource === "firstHeader") {
      return getCachedFirstHeading(app, entry.file) ?? entry.file.basename;
    }
    if (options.titleSource === "dateCreated") {
      return formatEntryDate(entry.file, "ctime", options.dateFormat);
    }
    return entry.file.basename;
  });

  // Resolve title dynamically when titleSource, file, or dateFormat changes
  useEffect(() => {
    if (options.titleSource === "none") return;

    if (options.titleSource === "fileName") {
      setResolvedTitle(entry.file.basename);
      return;
    }

    if (options.titleSource === "dateCreated") {
      setResolvedTitle(formatEntryDate(entry.file, "ctime", options.dateFormat));
      return;
    }

    // options.titleSource === "firstHeader"
    let cancelled = false;
    const refresh = () => {
      void resolveFirstHeaderOrLine(app, entry.file).then((title) => {
        if (!cancelled) {
          setResolvedTitle(title);
        }
      });
    };

    refresh();

    const metaRef = app.metadataCache.on("changed", (file) => {
      if (file.path === entry.file.path) {
        refresh();
      }
    });
    const modifyRef = app.vault.on("modify", (file) => {
      if (file.path === entry.file.path) {
        refresh();
      }
    });

    return () => {
      cancelled = true;
      app.metadataCache.offref(metaRef);
      app.vault.offref(modifyRef);
    };
  }, [app, entry.file, options.titleSource, options.dateFormat]);

  // Observe card height changes so virtualizer shrinks/grows tightly as editor loads or edits happen
  useEffect(() => {
    const el = cardRef.current;
    if (!el || !onHeightChange) return;

    const observer = new ResizeObserver(() => {
      onHeightChange();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [onHeightChange]);

  const handleTitleClick = (evt: React.MouseEvent) => {
    evt.preventDefault();
    const isModEvent = evt.ctrlKey || evt.metaKey;
    onEntryClick(entry, isModEvent);
  };

  const handleContextMenu = (evt: React.MouseEvent) => {
    onEntryContextMenu(evt, entry);
  };

  const handleHover = (evt: React.MouseEvent) => {
    if (app) {
      app.workspace.trigger("hover-link", {
        event: evt.nativeEvent,
        source: "bases",
        hoverParent: app.renderContext,
        targetEl: evt.currentTarget,
        linktext: entry.file.path,
      });
    }
  };

  const setEditorHost = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      let alive = true;
      // @ts-ignore using internal API to host an editable MarkdownView
      const leaf = new WorkspaceLeaf(app);
      void (async () => {
        try {
          await leaf.openFile(entry.file, {
            state: { mode: "source", source: false },
          });
          if (!alive) {
            try {
              leaf.detach();
            } catch {
              // ignore cleanup errors
            }
            return;
          }

          const view = leaf.view;
          if (!(view instanceof MarkdownView)) {
            node.replaceChildren();
            const err = node.createDiv("bases-feed-error");
            err.setText("Failed to load Markdown editor");
            return;
          }

          node.replaceChildren(view.containerEl);
        } catch (e) {
          if (alive) console.error("Error setting up editor:", e);
        }
      })();

      return () => {
        alive = false;
        node.replaceChildren();
        try {
          leaf.detach();
        } catch {
          // ignore cleanup errors
        }
      };
    },
    [app, entry.file],
  );

  const showTitle = options.titleSource !== "none";
  const showDateBadge =
    options.showDate &&
    !(options.titleSource === "dateCreated" && options.dateSource === "ctime");
  const [dateVersion, setDateVersion] = useState(0);

  // Keep modified timestamp fresh when editing inline
  useEffect(() => {
    if (!showDateBadge || options.dateSource !== "mtime") return;
    const modifyRef = app.vault.on("modify", (file) => {
      if (file.path === entry.file.path) {
        setDateVersion((v) => v + 1);
      }
    });
    return () => {
      app.vault.offref(modifyRef);
    };
  }, [app, entry.file.path, showDateBadge, options.dateSource]);

  const dateText = useMemo(
    () =>
      showDateBadge
        ? formatEntryDate(entry.file, options.dateSource, options.dateFormat)
        : "",
    [showDateBadge, entry.file, options.dateSource, options.dateFormat, dateVersion],
  );

  const visibleProperties = useMemo(() => {
    if (!options.showBottomProperties || properties.length === 0) {
      return [];
    }

    const rows: { id: string; displayName: string; value: Value | null }[] = [];
    for (const prop of properties) {
      const value = safeGetEntryValue(entry, prop.id);
      if (options.hideEmptyProperties && isEmptyBasesValue(value)) {
        continue;
      }
      rows.push({
        id: prop.id,
        displayName: prop.displayName,
        value,
      });
    }
    return rows;
  }, [
    entry,
    properties,
    options.showBottomProperties,
    options.hideEmptyProperties,
  ]);

  return (
    <div
      ref={cardRef}
      className="bases-feed-entry"
      onContextMenu={handleContextMenu}
    >
      {(showTitle || showDateBadge) && (
        <div className="bases-feed-entry-header">
          {showTitle && (
            <a
              className="bases-feed-entry-title"
              onClick={handleTitleClick}
              onMouseEnter={handleHover}
              href="#"
            >
              {resolvedTitle}
            </a>
          )}
          {showDateBadge && (
            <span
              className={
                showTitle
                  ? "bases-feed-entry-date"
                  : "bases-feed-entry-date is-clickable"
              }
              onClick={!showTitle ? handleTitleClick : undefined}
              onMouseEnter={!showTitle ? handleHover : undefined}
            >
              {dateText}
            </span>
          )}
        </div>
      )}

      <div className="bases-feed-entry-content">
        <div
          ref={setEditorHost}
          className="bases-feed-entry-editor"
          style={
            {
              "--metadata-display-editing": options.showInlineProperties
                ? "block"
                : "none",
            } as React.CSSProperties
          }
        />
      </div>

      {visibleProperties.length > 0 && (
        <div className="bases-feed-entry-properties">
          {visibleProperties.map((row) => (
            <div key={row.id} className="bases-feed-prop-row">
              <span className="bases-feed-prop-key">{row.displayName}</span>
              <PropertyValueCell value={row.value} app={app} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

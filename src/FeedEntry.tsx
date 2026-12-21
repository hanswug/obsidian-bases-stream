import { App, BasesEntry, setIcon, Value } from "obsidian";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { EntryContent } from "./EntryContent";
import { PropertyColumn, StreamViewOptions } from "./types";
import {
  formatEntryDate,
  getCachedFirstHeading,
  getCachedSmartTitle,
  isEmptyBasesValue,
  resolveFirstHeaderOrLine,
  resolveSmartTitle,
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

const OpenNoteButton: React.FC<{
  floating: boolean;
  onClick: (evt: React.MouseEvent) => void;
  onMouseEnter: (evt: React.MouseEvent) => void;
}> = ({ floating, onClick, onMouseEnter }) => {
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (btnRef.current) {
      setIcon(btnRef.current, "arrow-up-right");
    }
  }, []);

  return (
    <button
      ref={btnRef}
      type="button"
      className={
        floating
          ? "bases-feed-open-btn is-floating clickable-icon"
          : "bases-feed-open-btn clickable-icon"
      }
      aria-label="Open note"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
    />
  );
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
  const blurTimerRef = useRef<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [titleState, setTitleState] = useState<{
    text: string;
    isQuiet: boolean;
  }>(() => {
    if (options.titleSource === "smart") {
      return getCachedSmartTitle(app, entry.file);
    }
    if (options.titleSource === "firstHeader") {
      return {
        text: getCachedFirstHeading(app, entry.file) ?? entry.file.basename,
        isQuiet: false,
      };
    }
    if (options.titleSource === "dateCreated") {
      return {
        text: formatEntryDate(entry.file, "ctime", options.dateFormat),
        isQuiet: false,
      };
    }
    return { text: entry.file.basename, isQuiet: false };
  });

  // Resolve title dynamically when titleSource, file, or dateFormat changes
  useEffect(() => {
    if (options.titleSource === "none") return;

    if (options.titleSource === "fileName") {
      setTitleState({ text: entry.file.basename, isQuiet: false });
      return;
    }

    if (options.titleSource === "dateCreated") {
      setTitleState({
        text: formatEntryDate(entry.file, "ctime", options.dateFormat),
        isQuiet: false,
      });
      return;
    }

    // options.titleSource === "smart" or "firstHeader"
    let cancelled = false;
    const refresh = () => {
      if (options.titleSource === "smart") {
        void resolveSmartTitle(app, entry.file).then((result) => {
          if (!cancelled) {
            setTitleState(result);
          }
        });
      } else {
        void resolveFirstHeaderOrLine(app, entry.file).then((title) => {
          if (!cancelled) {
            setTitleState({ text: title, isQuiet: false });
          }
        });
      }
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

  // Clear pending blur timeout on unmount
  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
    };
  }, []);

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

  const handleOpenClick = (evt: React.MouseEvent) => {
    evt.preventDefault();
    evt.stopPropagation();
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

  const handleCardBlur = (evt: React.FocusEvent<HTMLDivElement>) => {
    if (!isEditing || options.editMode !== "clickToEdit") return;
    const nextTarget = evt.relatedTarget as Node | null;
    if (nextTarget && cardRef.current?.contains(nextTarget)) {
      return;
    }

    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
    }

    blurTimerRef.current = window.setTimeout(() => {
      blurTimerRef.current = null;
      const active = activeDocument.activeElement;
      if (active && cardRef.current?.contains(active)) {
        return;
      }
      // Keep editor alive while Obsidian autocomplete or context menus are open
      if (activeDocument.querySelector(".suggestion-container, .menu")) {
        return;
      }
      setIsEditing(false);
    }, 120);
  };

  const handleCardFocus = () => {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
  };

  const showTitle = options.titleSource !== "none";
  const showDateBadge =
    options.showDate &&
    !(options.titleSource === "dateCreated" && options.dateSource === "ctime");
  const hasHeader = showTitle || showDateBadge;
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
    [
      showDateBadge,
      entry.file,
      options.dateSource,
      options.dateFormat,
      dateVersion,
    ],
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

  const isCompactProps = options.propertiesLayout === "compact";

  return (
    <div
      ref={cardRef}
      className={
        isEditing
          ? "bases-feed-entry is-editing"
          : "bases-feed-entry"
      }
      onContextMenu={handleContextMenu}
      onBlur={handleCardBlur}
      onFocus={handleCardFocus}
    >
      {hasHeader ? (
        <div
          className={
            !showTitle
              ? "bases-feed-entry-header is-date-only"
              : titleState.isQuiet
                ? "bases-feed-entry-header is-quiet-header"
                : "bases-feed-entry-header"
          }
        >
          {showTitle && (
            <a
              className={
                titleState.isQuiet
                  ? "bases-feed-entry-title is-quiet"
                  : "bases-feed-entry-title"
              }
              onClick={handleOpenClick}
              onMouseEnter={handleHover}
              href="#"
            >
              {titleState.text}
            </a>
          )}
          <div className="bases-feed-entry-meta">
            {showTitle && (
              <OpenNoteButton
                floating={false}
                onClick={handleOpenClick}
                onMouseEnter={handleHover}
              />
            )}
            {showDateBadge && (
              <span
                className={
                  showTitle
                    ? "bases-feed-entry-date"
                    : "bases-feed-entry-date is-clickable"
                }
                onClick={!showTitle ? handleOpenClick : undefined}
                onMouseEnter={!showTitle ? handleHover : undefined}
              >
                {dateText}
              </span>
            )}
            {!showTitle && (
              <OpenNoteButton
                floating={false}
                onClick={handleOpenClick}
                onMouseEnter={handleHover}
              />
            )}
          </div>
        </div>
      ) : (
        <OpenNoteButton
          floating={true}
          onClick={handleOpenClick}
          onMouseEnter={handleHover}
        />
      )}

      <div className="bases-feed-entry-content">
        <EntryContent
          app={app}
          file={entry.file}
          options={options}
          isEditing={isEditing}
          onEnterEdit={() => setIsEditing(true)}
          onExitEdit={() => setIsEditing(false)}
        />
      </div>

      {visibleProperties.length > 0 && (
        <div
          className={
            isCompactProps
              ? "bases-feed-entry-properties is-compact"
              : "bases-feed-entry-properties is-rows"
          }
        >
          {visibleProperties.map((row) => {
            const hideKeyInCompact =
              isCompactProps && row.id === "file.tags";
            return (
              <div key={row.id} className="bases-feed-prop-row">
                {!hideKeyInCompact && (
                  <span className="bases-feed-prop-key">{row.displayName}</span>
                )}
                <PropertyValueCell value={row.value} app={app} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

import { App, BasesEntry, setIcon, Value } from "obsidian";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useApp } from "./hooks";
import { FeedEntry } from "./FeedEntry";
import { PropertyColumn, StreamGroup, StreamViewOptions } from "./types";

const VIRTUALIZATION_THRESHOLD = 40;

export interface FeedReactViewProps {
  entries: BasesEntry[];
  groups: StreamGroup[];
  isGrouped: boolean;
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: React.MouseEvent, entry: BasesEntry) => void;
  scrollElement: HTMLElement;
  options: StreamViewOptions;
  properties: PropertyColumn[];
}

export const FeedReactView: React.FC<FeedReactViewProps> = ({
  entries,
  groups,
  isGrouped,
  onEntryClick,
  onEntryContextMenu,
  scrollElement,
  options,
  properties,
}) => {
  const app = useApp();
  const isEmbedded = Boolean(
    scrollElement.closest(".internal-embed, .block-language-base"),
  );
  const shouldVirtualize =
    !isGrouped && !isEmbedded && entries.length > VIRTUALIZATION_THRESHOLD;

  return (
    <div className={isEmbedded ? "bases-feed is-embedded" : "bases-feed is-standalone"}>
      {entries.length === 0 ? (
        <div className="bases-feed-empty">No notes to display</div>
      ) : isGrouped ? (
        <div className="bases-feed-groups">
          {groups.map((group) => (
            <GroupSection
              key={group.id}
              group={group}
              app={app}
              options={options}
              properties={properties}
              onEntryClick={onEntryClick}
              onEntryContextMenu={onEntryContextMenu}
            />
          ))}
        </div>
      ) : shouldVirtualize ? (
        <VirtualizedFeed
          entries={entries}
          scrollElement={scrollElement}
          options={options}
          properties={properties}
          onEntryClick={onEntryClick}
          onEntryContextMenu={onEntryContextMenu}
        />
      ) : (
        <div className="bases-feed-list">
          {entries.map((entry) => (
            <FeedEntry
              key={entry.file.path}
              entry={entry}
              app={app}
              options={options}
              properties={properties}
              onEntryClick={onEntryClick}
              onEntryContextMenu={onEntryContextMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface GroupSectionProps {
  group: StreamGroup;
  app: App;
  options: StreamViewOptions;
  properties: PropertyColumn[];
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: React.MouseEvent, entry: BasesEntry) => void;
}

const GroupHeaderValue: React.FC<{
  value: Value | null;
  hasKey: boolean;
  app: App;
}> = ({ value, hasKey, app }) => {
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = labelRef.current;
    if (!el) return;
    el.empty();

    if (!hasKey || !value) {
      el.createSpan({ cls: "bases-feed-group-empty-label", text: "None" });
      return;
    }

    try {
      value.renderTo(el, app.renderContext);
    } catch {
      el.setText(value.toString());
    }
  }, [value, hasKey, app]);

  return <div ref={labelRef} className="bases-feed-group-label" />;
};

const GroupSection: React.FC<GroupSectionProps> = ({
  group,
  app,
  options,
  properties,
  onEntryClick,
  onEntryContextMenu,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const chevronRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (chevronRef.current) {
      setIcon(chevronRef.current, "chevron-down");
    }
  }, []);

  return (
    <section
      className={
        collapsed ? "bases-feed-group is-collapsed" : "bases-feed-group"
      }
    >
      <button
        type="button"
        className="bases-feed-group-header"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
      >
        <span ref={chevronRef} className="bases-feed-group-chevron" />
        <GroupHeaderValue
          value={group.key}
          hasKey={group.hasKey}
          app={app}
        />
        <span className="bases-feed-group-count">{group.entries.length}</span>
      </button>

      {!collapsed && (
        <div className="bases-feed-list">
          {group.entries.map((entry) => (
            <FeedEntry
              key={entry.file.path}
              entry={entry}
              app={app}
              options={options}
              properties={properties}
              onEntryClick={onEntryClick}
              onEntryContextMenu={onEntryContextMenu}
            />
          ))}
        </div>
      )}
    </section>
  );
};

interface VirtualizedFeedProps {
  entries: BasesEntry[];
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: React.MouseEvent, entry: BasesEntry) => void;
  scrollElement: HTMLElement;
  options: StreamViewOptions;
  properties: PropertyColumn[];
}

const VirtualizedFeed: React.FC<VirtualizedFeedProps> = ({
  entries,
  onEntryClick,
  onEntryContextMenu,
  scrollElement,
  options,
  properties,
}) => {
  const app = useApp();
  const getScrollEl = useMemo(() => () => scrollElement, [scrollElement]);
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const rowVirtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: getScrollEl,
    getItemKey: (index) => entries[index]?.file.path ?? index,
    estimateSize: () => 120,
    overscan: 6,
    measureElement: (element) =>
      (element as HTMLElement | null)?.getBoundingClientRect().height ?? 0,
  });

  const handleItemHeightChange = useCallback(
    (index: number) => {
      const node = itemRefs.current.get(index);
      if (node) {
        rowVirtualizer.measureElement(node);
      }
    },
    [rowVirtualizer],
  );

  const virtualItems = rowVirtualizer.getVirtualItems();

  return (
    <div
      className="bases-feed-virtualizer"
      style={{ height: rowVirtualizer.getTotalSize() }}
    >
      {virtualItems.map((vi) => {
        const entry = entries[vi.index];
        if (!entry) return null;
        return (
          <div
            key={vi.key}
            data-index={vi.index}
            ref={(node) => {
              if (node) {
                itemRefs.current.set(vi.index, node);
                rowVirtualizer.measureElement(node);
              } else {
                itemRefs.current.delete(vi.index);
              }
            }}
            className="bases-feed-virtual-item"
            style={{
              transform: `translateY(${vi.start}px)`,
            }}
          >
            <FeedEntry
              entry={entry}
              app={app}
              options={options}
              properties={properties}
              onEntryClick={onEntryClick}
              onEntryContextMenu={onEntryContextMenu}
              onHeightChange={() => handleItemHeightChange(vi.index)}
            />
          </div>
        );
      })}
    </div>
  );
};

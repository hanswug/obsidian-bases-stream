import { BasesEntry } from "obsidian";
import React, { useCallback, useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useApp } from "./hooks";
import { FeedEntry } from "./FeedEntry";
import { PropertyColumn, StreamViewOptions } from "./types";

const VIRTUALIZATION_THRESHOLD = 40;

export interface FeedReactViewProps {
  entries: BasesEntry[];
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: React.MouseEvent, entry: BasesEntry) => void;
  scrollElement: HTMLElement;
  options: StreamViewOptions;
  properties: PropertyColumn[];
}

export const FeedReactView: React.FC<FeedReactViewProps> = ({
  entries,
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
    !isEmbedded && entries.length > VIRTUALIZATION_THRESHOLD;

  return (
    <div className="bases-feed">
      {entries.length === 0 ? (
        <div className="bases-feed-empty">No notes to display</div>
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

const VirtualizedFeed: React.FC<FeedReactViewProps> = ({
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

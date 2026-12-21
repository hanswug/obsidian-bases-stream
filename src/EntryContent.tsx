import {
  App,
  Component,
  MarkdownRenderer,
  MarkdownView,
  TFile,
  WorkspaceLeaf,
} from "obsidian";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ClampHeight, StreamViewOptions } from "./types";

const CLAMP_HEIGHT_PX: Record<ClampHeight, number | null> = {
  none: null,
  short: 160,
  medium: 280,
  tall: 440,
};
import { preparePreviewMarkdown } from "./utils/entry-helpers";

export interface EntryContentProps {
  app: App;
  file: TFile;
  options: StreamViewOptions;
  isEditing: boolean;
  onEnterEdit: () => void;
  onExitEdit: () => void;
}

/**
 * Renders either a lightweight Obsidian Markdown preview (at rest in click-to-edit mode)
 * or an embedded live CodeMirror MarkdownView (while editing or in always-live mode).
 */
export const EntryContent: React.FC<EntryContentProps> = ({
  app,
  file,
  options,
  isEditing,
  onEnterEdit,
  onExitEdit,
}) => {
  const mountLiveEditor =
    options.editMode === "alwaysLive" ||
    options.showInlineProperties ||
    isEditing;

  if (mountLiveEditor) {
    return (
      <LiveMarkdownEditor
        app={app}
        file={file}
        showInlineProperties={options.showInlineProperties}
        autoFocus={isEditing && options.editMode === "clickToEdit"}
        canExitOnEscape={options.editMode === "clickToEdit" && !options.showInlineProperties}
        onExitEdit={onExitEdit}
      />
    );
  }

  return (
    <MarkdownPreviewBody
      app={app}
      file={file}
      stripLeadingHeading={
        options.titleSource === "firstHeader" || options.titleSource === "smart"
      }
      clampHeight={options.clampHeight}
      onEnterEdit={onEnterEdit}
    />
  );
};

interface MarkdownPreviewBodyProps {
  app: App;
  file: TFile;
  stripLeadingHeading: boolean;
  clampHeight: ClampHeight;
  onEnterEdit: () => void;
}

const MarkdownPreviewBody: React.FC<MarkdownPreviewBodyProps> = ({
  app,
  file,
  stripLeadingHeading,
  clampHeight,
  onEnterEdit,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [renderState, setRenderState] = useState<{
    isEmpty: boolean;
    headingOnly: boolean;
  }>({ isEmpty: false, headingOnly: false });
  const [expanded, setExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const maxHeightPx = CLAMP_HEIGHT_PX[clampHeight];

  useEffect(() => {
    setExpanded(false);
  }, [clampHeight, file.path]);

  const measureOverflow = useCallback(() => {
    const el = containerRef.current;
    if (!el || maxHeightPx === null) {
      setIsOverflowing(false);
      return;
    }
    setIsOverflowing(el.scrollHeight > maxHeightPx + 8);
  }, [maxHeightPx]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let component: Component | null = null;

    const renderPreview = async () => {
      try {
        const raw = await app.vault.cachedRead(file);
        if (cancelled) return;

        const { markdown, isEmpty, strippedHeading } = preparePreviewMarkdown(
          raw,
          stripLeadingHeading,
        );

        component?.unload();
        component = new Component();
        component.load();
        el.empty();

        if (markdown.length === 0) {
          setRenderState({
            isEmpty,
            headingOnly: !isEmpty && strippedHeading,
          });
          return;
        }

        setRenderState({ isEmpty: false, headingOnly: false });
        await MarkdownRenderer.render(app, markdown, el, file.path, component);
        if (!cancelled) {
          window.requestAnimationFrame(measureOverflow);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to render stream preview:", file.path, err);
        }
      }
    };

    void renderPreview();

    const modifyRef = app.vault.on("modify", (modifiedFile) => {
      if (modifiedFile.path === file.path) {
        void renderPreview();
      }
    });

    return () => {
      cancelled = true;
      app.vault.offref(modifyRef);
      component?.unload();
      el.empty();
    };
  }, [app, file, stripLeadingHeading, measureOverflow]);

  // Re-check overflow when images load or container width changes
  useEffect(() => {
    const el = containerRef.current;
    if (!el || maxHeightPx === null) {
      setIsOverflowing(false);
      return;
    }

    measureOverflow();
    const observer = new ResizeObserver(() => {
      measureOverflow();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [maxHeightPx, measureOverflow, renderState.isEmpty]);

  const handleClick = (evt: React.MouseEvent<HTMLDivElement>) => {
    const target = evt.target as HTMLElement | null;
    if (!target) return;

    // Preserve native interaction on links, tags, embeds, and interactive controls
    const internalLink = target.closest<HTMLElement>("a.internal-link");
    if (internalLink) {
      evt.preventDefault();
      evt.stopPropagation();
      const href =
        internalLink.getAttribute("data-href") ??
        internalLink.getAttribute("href") ??
        "";
      if (href) {
        void app.workspace.openLinkText(
          href,
          file.path,
          evt.metaKey || evt.ctrlKey,
        );
      }
      return;
    }

    const externalLink = target.closest<HTMLAnchorElement>("a.external-link");
    if (externalLink) {
      evt.stopPropagation();
      return;
    }

    const tagLink = target.closest<HTMLAnchorElement>("a.tag");
    if (tagLink) {
      evt.preventDefault();
      evt.stopPropagation();
      const tagText = tagLink.textContent?.trim();
      if (tagText) {
        // Trigger Obsidian's global search for this tag
        const searchPlugin = (
          app as unknown as {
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

    // Do not hijack text selection drags
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.toString().length > 0) {
      return;
    }

    onEnterEdit();
  };

  const handleMouseOver = (evt: React.MouseEvent<HTMLDivElement>) => {
    const target = evt.target as HTMLElement | null;
    const internalLink = target?.closest<HTMLElement>("a.internal-link");
    if (!internalLink) return;
    const href =
      internalLink.getAttribute("data-href") ??
      internalLink.getAttribute("href") ??
      "";
    if (!href) return;
    app.workspace.trigger("hover-link", {
      event: evt.nativeEvent,
      source: "bases",
      hoverParent: app.renderContext,
      targetEl: internalLink,
      linktext: href,
      sourcePath: file.path,
    });
  };

  const isClamped = maxHeightPx !== null && isOverflowing && !expanded;
  const showClampToggle = maxHeightPx !== null && isOverflowing;

  return (
    <div
      className="bases-feed-entry-preview markdown-rendered"
      onClick={handleClick}
      onMouseOver={handleMouseOver}
    >
      <div
        ref={containerRef}
        className={
          renderState.isEmpty || renderState.headingOnly
            ? "bases-feed-preview-body is-hidden"
            : isClamped
              ? "bases-feed-preview-body is-clamped"
              : "bases-feed-preview-body"
        }
        style={
          isClamped
            ? ({ "--stream-clamp-height": `${maxHeightPx}px` } as React.CSSProperties)
            : undefined
        }
      />
      {showClampToggle && (
        <button
          type="button"
          className="bases-feed-clamp-toggle"
          onClick={(evt) => {
            evt.preventDefault();
            evt.stopPropagation();
            setExpanded((prev) => !prev);
          }}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
      {renderState.isEmpty && (
        <div className="bases-feed-empty-note-placeholder">
          Empty note — click to write…
        </div>
      )}
    </div>
  );
};

interface LiveMarkdownEditorProps {
  app: App;
  file: TFile;
  showInlineProperties: boolean;
  autoFocus: boolean;
  canExitOnEscape: boolean;
  onExitEdit: () => void;
}

const LiveMarkdownEditor: React.FC<LiveMarkdownEditorProps> = ({
  app,
  file,
  showInlineProperties,
  autoFocus,
  canExitOnEscape,
  onExitEdit,
}) => {
  const viewRef = useRef<MarkdownView | null>(null);

  const setEditorHost = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      let alive = true;
      const LeafCtor = WorkspaceLeaf as unknown as new (
        app: App,
      ) => WorkspaceLeaf;
      const leaf = new LeafCtor(app);

      void (async () => {
        try {
          await leaf.openFile(file, {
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

          viewRef.current = view;
          node.replaceChildren(view.containerEl);

          if (autoFocus) {
            window.requestAnimationFrame(() => {
              if (!alive) return;
              view.editor?.focus();
            });
          }
        } catch (e) {
          if (alive) console.error("Error setting up editor:", e);
        }
      })();

      return () => {
        alive = false;
        const currentView = viewRef.current;
        viewRef.current = null;
        void (async () => {
          try {
            if (currentView) {
              await currentView.save();
            }
          } catch {
            // ignore save errors on teardown
          } finally {
            node.replaceChildren();
            try {
              leaf.detach();
            } catch {
              // ignore cleanup errors
            }
          }
        })();
      };
    },
    [app, file, autoFocus],
  );

  const handleKeyDown = (evt: React.KeyboardEvent<HTMLDivElement>) => {
    if (canExitOnEscape && evt.key === "Escape") {
      // Do not exit edit mode if an Obsidian autocomplete popup is open
      if (activeDocument.querySelector(".suggestion-container, .menu")) {
        return;
      }
      evt.preventDefault();
      evt.stopPropagation();
      void (async () => {
        try {
          await viewRef.current?.save();
        } catch {
          // ignore
        }
        onExitEdit();
      })();
    }
  };

  return (
    <div
      ref={setEditorHost}
      className="bases-feed-entry-editor"
      onKeyDown={handleKeyDown}
      style={
        {
          "--metadata-display-editing": showInlineProperties ? "block" : "none",
        } as React.CSSProperties
      }
    />
  );
};

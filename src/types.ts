import { BasesEntry, BasesPropertyId, Value } from "obsidian";

export type TitleSource =
  | "smart"
  | "fileName"
  | "firstHeader"
  | "dateCreated"
  | "none";

export type DateSource = "ctime" | "mtime";

export type EditMode = "clickToEdit" | "alwaysLive";

export type PropertiesLayout = "compact" | "rows";

export type ClampHeight = "none" | "short" | "medium" | "tall";

export interface PropertyColumn {
  id: BasesPropertyId;
  displayName: string;
}

export interface StreamGroup {
  id: string;
  key: Value | null;
  hasKey: boolean;
  entries: BasesEntry[];
}

export interface StreamViewOptions {
  titleSource: TitleSource;
  showDate: boolean;
  dateSource: DateSource;
  dateFormat: string;
  showBottomProperties: boolean;
  propertiesLayout: PropertiesLayout;
  hideEmptyProperties: boolean;
  editMode: EditMode;
  clampHeight: ClampHeight;
  showInlineProperties: boolean;
}

export interface StreamEntryCallbacks {
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: React.MouseEvent, entry: BasesEntry) => void;
}

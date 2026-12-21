import { BasesEntry, BasesPropertyId } from "obsidian";

export type TitleSource = "fileName" | "firstHeader" | "dateCreated" | "none";

export type DateSource = "ctime" | "mtime";

export interface PropertyColumn {
  id: BasesPropertyId;
  displayName: string;
}

export interface StreamViewOptions {
  titleSource: TitleSource;
  showDate: boolean;
  dateSource: DateSource;
  dateFormat: string;
  showBottomProperties: boolean;
  hideEmptyProperties: boolean;
  showInlineProperties: boolean;
}

export interface StreamEntryCallbacks {
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: React.MouseEvent, entry: BasesEntry) => void;
}

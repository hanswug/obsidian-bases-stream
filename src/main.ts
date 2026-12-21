import { BasesAllOptions, BasesViewConfig, Plugin } from "obsidian";
import { StreamView, StreamViewType } from "./stream-view";
import { DEFAULT_DATE_FORMAT } from "./utils/entry-helpers";

export default class BasesStreamPlugin extends Plugin {
  onload() {
    this.registerBasesView(StreamViewType, {
      name: "Stream",
      icon: "lucide-newspaper",
      factory: (controller, containerEl) =>
        new StreamView(controller, containerEl),
      options: (config: BasesViewConfig): BasesAllOptions[] => [
        {
          key: "titleSource",
          type: "dropdown",
          displayName: "Post title",
          default: "smart",
          options: {
            smart: "Smart (heading, title, or quiet ID)",
            fileName: "File name",
            firstHeader: "First heading (fallback: first line)",
            dateCreated: "Date created",
            none: "None",
          },
        },
        {
          key: "showDate",
          type: "toggle",
          displayName: "Show date & time",
          default: false,
        },
        {
          key: "dateSource",
          type: "dropdown",
          displayName: "Date source",
          default: "ctime",
          options: {
            ctime: "Date created",
            mtime: "Date modified",
          },
          shouldHide: () => !config.get("showDate"),
        },
        {
          key: "dateFormat",
          type: "text",
          displayName: "Date & time format",
          default: DEFAULT_DATE_FORMAT,
          placeholder: DEFAULT_DATE_FORMAT,
          shouldHide: () =>
            !config.get("showDate") &&
            config.get("titleSource") !== "dateCreated",
        },
        {
          key: "showBottomProperties",
          type: "toggle",
          displayName: "Show properties & tags at bottom",
          default: false,
        },
        {
          key: "propertiesLayout",
          type: "dropdown",
          displayName: "Properties layout",
          default: "compact",
          options: {
            compact: "Compact inline",
            rows: "Rows",
          },
          shouldHide: () => !config.get("showBottomProperties"),
        },
        {
          key: "hideEmptyProperties",
          type: "toggle",
          displayName: "Hide empty properties",
          default: true,
          shouldHide: () => !config.get("showBottomProperties"),
        },
        {
          key: "editMode",
          type: "dropdown",
          displayName: "Editing mode",
          default: "clickToEdit",
          options: {
            clickToEdit: "Click to edit",
            alwaysLive: "Always live",
          },
        },
        {
          key: "clampHeight",
          type: "dropdown",
          displayName: "Clamp long posts",
          default: "none",
          options: {
            none: "Off",
            short: "Short",
            medium: "Medium",
            tall: "Tall",
          },
          shouldHide: () =>
            config.get("editMode") === "alwaysLive" ||
            Boolean(config.get("showInlineProperties")),
        },
        {
          key: "showInlineProperties",
          type: "toggle",
          displayName: "Show inline editor properties",
          default: false,
        },
      ],
    });
  }

  onunload() {}
}

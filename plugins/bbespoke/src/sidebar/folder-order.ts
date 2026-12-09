// The "Folder order" choices, and the saved custom order. No imports, so the
// server's settings list can load it too.
//   az:     folders by name; they never move on their own
//   newest: the folder where you last started a thread comes first
//   custom: the order you dragged the folders into (folder-drag.ts)
export const FOLDER_ORDERS = ["az", "newest", "custom"] as const;
export type FolderOrder = (typeof FOLDER_ORDERS)[number];
export const DEFAULT_FOLDER_ORDER: FolderOrder = "az";

/** How to sort the folders: the chosen order, and the folder IDs of the custom order. */
export interface FolderSort {
  order: FolderOrder;
  custom: readonly string[];
}

export const DEFAULT_FOLDER_SORT: FolderSort = { order: DEFAULT_FOLDER_ORDER, custom: [] };

export function parseFolderOrder(value: unknown): FolderOrder {
  return FOLDER_ORDERS.find((option) => option === value) ?? DEFAULT_FOLDER_ORDER;
}

/** The custom order is saved as folder IDs split by commas. */
export function parseCustomOrder(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return value
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id !== "");
}

export function formatCustomOrder(ids: readonly string[]): string {
  return ids.join(",");
}

export function folderSortOf(values: Readonly<Record<string, unknown>> | undefined): FolderSort {
  return { order: parseFolderOrder(values?.folderOrder), custom: parseCustomOrder(values?.folderCustomOrder) };
}

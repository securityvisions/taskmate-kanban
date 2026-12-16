import { createContext, useContext } from "react";
import type { BoardController } from "./useBoard";
import type { Filters, Sort } from "./queries";

export type Panel =
  | { kind: "task"; columnId: string; id?: string; title?: string; focusSteps?: boolean }
  | { kind: "column"; id?: string; remove?: boolean }
  | { kind: "board" }
  | { kind: "palette" }
  | { kind: "shortcuts" }
  | { kind: "film" }
  | { kind: "focus" };

export interface Preferences {
  view: "board" | "list";
  compact: boolean;
  landscape: boolean;
  singleKeys: boolean;
}

export interface Workspace extends BoardController, Preferences {
  today: string;
  newTaskColumn: string;
  setMobileColumn: (id: string | null) => void;
  open: (panel: Panel | null) => void;
  preferences: (patch: Partial<Preferences>) => void;
  filters: Filters;
  setFilters: (filters: Filters) => void;
  sort: Sort;
  setSort: (sort: Sort) => void;
  reveal: (columnId: string, taskId?: string) => void;
  complete: (id: string) => void;
}

export const WorkspaceContext = createContext<Workspace | null>(null);
export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("تخته در دسترس نیست.");
  return workspace;
}

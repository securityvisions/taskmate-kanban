import { covers, KanbanBoard, type BoardSnapshot } from "./domain.ts";
import { dayKey, localDay } from "./format.ts";

export const boardKey = "taskmate.board.v1";
type StoragePort = Pick<Storage, "getItem" | "setItem">;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function validTitle(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function unique(id: unknown, seen: Set<string>) {
  if (!validTitle(id) || seen.has(id)) return false;
  seen.add(id);
  return true;
}

export function isSnapshot(value: unknown): value is BoardSnapshot {
  if (!record(value) || value.version !== 1 || !Array.isArray(value.columns) || !value.columns.length)
    return false;
  if (value.title !== undefined && !validTitle(value.title)) return false;
  if (
    value.nextNumber !== undefined &&
    (!Number.isSafeInteger(value.nextNumber) || Number(value.nextNumber) < 1)
  )
    return false;

  const ids = new Set<string>();
  const valid = value.columns.every((column: unknown) => {
    if (
      !record(column) ||
      !unique(column.id, ids) ||
      !validTitle(column.title) ||
      !Array.isArray(column.tasks)
    )
      return false;
    return column.tasks.every((task: unknown) => {
      if (!record(task) || !unique(task.id, ids) || !validTitle(task.title)) return false;
      if (
        !Number.isSafeInteger(task.number) ||
        Number(task.number) < 1 ||
        typeof task.description !== "string" ||
        typeof task.createdAt !== "string"
      )
        return false;
      if (task.label !== undefined && typeof task.label !== "string") return false;
      if (task.cover !== undefined && !covers.some((cover) => cover === task.cover)) return false;
      if (task.priority !== undefined && ![0, 1, 2, 3].some((priority) => priority === task.priority))
        return false;
      if (
        task.due !== undefined &&
        task.due !== "" &&
        (typeof task.due !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(task.due) ||
          dayKey(localDay(task.due)) !== task.due)
      )
        return false;
      const steps = new Set<string>();
      return (
        task.steps === undefined ||
        (Array.isArray(task.steps) &&
          task.steps.every(
            (step: unknown) =>
              record(step) &&
              unique(step.id, steps) &&
              validTitle(step.title) &&
              typeof step.done === "boolean",
          ))
      );
    });
  });
  return (
    valid && (value.doneColumnId == null || value.columns.some((column) => column.id === value.doneColumnId))
  );
}

/** Dependency-inverted persistence contract (Repository pattern). */
export interface BoardRepository {
  load(): KanbanBoard | null;
  save(board: KanbanBoard): void;
}

export class LocalStorageBoardRepository implements BoardRepository {
  private readonly storage: StoragePort;

  constructor(storage: StoragePort) {
    this.storage = storage;
  }

  load() {
    const raw = this.storage.getItem(boardKey);
    if (raw === null) return null;
    const data: unknown = JSON.parse(raw);
    if (!isSnapshot(data)) throw new Error("خواندن اطلاعات ذخیره‌شده ممکن نیست.");
    return new KanbanBoard(data);
  }

  save(board: KanbanBoard) {
    this.storage.setItem(boardKey, JSON.stringify(board));
  }
}

export class InMemoryBoardRepository implements BoardRepository {
  private snapshot: BoardSnapshot | null = null;

  load() {
    return this.snapshot ? new KanbanBoard(this.snapshot) : null;
  }

  save(board: KanbanBoard) {
    this.snapshot = board.toJSON();
  }
}

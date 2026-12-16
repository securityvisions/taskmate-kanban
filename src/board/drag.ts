import type { BoardColumn, Task } from "./domain.ts";

export interface Position {
  columnId: string;
  index: number;
}

export interface Drag extends Position {
  id: string;
  keyboard: boolean;
  fromMenu?: boolean;
}

interface Lane {
  column: BoardColumn;
  tasks: Task[];
}

export function destinationTasks(lane: Lane, id: string) {
  return lane.tasks.filter((task) => task.id !== id);
}

// Only the visible cards participate in collision detection. Map the final slot
// back into the unfiltered column without changing the order of hidden cards.
export function insertionIndex(lane: Lane, id: string, index: number) {
  const visible = destinationTasks(lane, id);
  const all = lane.column.tasks.filter((task) => task.id !== id);
  if (visible[index]) return all.indexOf(visible[index]);
  if (!visible.length) return all.length;
  return all.indexOf(visible[visible.length - 1]) + 1;
}

export function arrowPosition(lanes: Lane[], drag: Drag, key: string): Drag {
  const current = lanes.findIndex((lane) => lane.column.id === drag.columnId);
  const dx = key === "ArrowLeft" ? 1 : key === "ArrowRight" ? -1 : 0;
  const dy = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
  const target = lanes[current + dx];
  if (!target) return drag;
  const length = destinationTasks(target, drag.id).length;
  return { ...drag, columnId: target.column.id, index: Math.max(0, Math.min(length, drag.index + dy)) };
}

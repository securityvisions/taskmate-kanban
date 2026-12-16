import type { BoardColumn, KanbanBoard, Priority, Task } from "./domain.ts";
import { normalize } from "./format.ts";

export const labels = ["طراحی", "توسعه", "ارائه", "تحلیل", "پژوهش", "آزمون", "مستندات"];
export const priorities = ["بدون اولویت", "کم", "متوسط", "زیاد"] as const;
export const sorts = {
  manual: "ترتیب دستی",
  priority: "اولویت بیشتر",
  due: "نزدیک‌ترین موعد",
  newest: "جدیدترین",
};
export type Sort = keyof typeof sorts;
export const periods = {
  today: "امروز",
  overdue: "عقب‌افتاده",
  upcoming: "روزهای آینده",
  undated: "بدون موعد",
};
export interface Filters {
  label?: string;
  priority?: Priority;
  period?: keyof typeof periods;
}

export function taskLabels(board: KanbanBoard) {
  return [
    ...new Set([
      ...labels,
      ...board.columns.flatMap((column) => column.tasks.map((task) => task.label).filter(Boolean)),
    ]),
  ];
}

export function matches(task: Task, filters: Filters, today: string, done: boolean) {
  if (filters.label !== undefined && task.label !== filters.label) return false;
  if (filters.priority !== undefined && task.priority !== filters.priority) return false;
  switch (filters.period) {
    case "today":
      return task.due === today;
    case "overdue":
      return !done && Boolean(task.due) && task.due < today;
    case "upcoming":
      return task.due > today;
    case "undated":
      return !task.due;
    default:
      return true;
  }
}

export function visibleTasks(
  column: BoardColumn,
  filters: Filters,
  sort: Sort,
  today: string,
  done: boolean,
) {
  const tasks = column.tasks.filter((task) => matches(task, filters, today, done));
  switch (sort) {
    case "priority":
      return tasks.sort((a, b) => b.priority - a.priority);
    case "due":
      return tasks.sort((a, b) => (a.due || "z").localeCompare(b.due || "z"));
    case "newest":
      return tasks.sort((a, b) => b.number - a.number);
    default:
      return tasks;
  }
}

export function searchable(task: Task, query: string) {
  return [
    task.title,
    task.description,
    task.label,
    "#" + task.number,
    "TM-" + task.number,
    ...task.steps.map((step) => step.title),
  ].some((value) => normalize(value).includes(query));
}

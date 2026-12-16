export type Priority = 0 | 1 | 2 | 3;
export const covers = ["", "silk", "lut", "alborz", "grid", "sea"] as const;
export type Cover = (typeof covers)[number];

export interface Step {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskDetails {
  title: string;
  description: string;
  due: string;
  priority: Priority;
  label: string;
  steps: Step[];
  cover: Cover;
}

// The original v1 format had none of the optional fields. Keep those boards readable.
export interface TaskProps extends Partial<TaskDetails> {
  id: string;
  number: number;
  createdAt: string;
  title: string;
  description: string;
}

export interface ColumnProps {
  id: string;
  title: string;
  tasks: TaskProps[];
}

export interface BoardSnapshot {
  version: 1;
  title?: string;
  doneColumnId?: string | null;
  nextNumber?: number;
  columns: ColumnProps[];
}

export function uid(prefix: string) {
  const token =
    globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${token}`;
}

function titleOf(value: string) {
  const text = value.trim().replace(/\s+/g, " ");
  if (!text) throw new Error("عنوان نمی‌تواند خالی باشد.");
  return text;
}

export class Task implements TaskDetails {
  readonly id: string;
  readonly number: number;
  readonly createdAt: string;
  readonly title: string;
  readonly description: string;
  readonly label: string;
  readonly priority: Priority;
  readonly due: string;
  readonly steps: Step[];
  readonly cover: Cover;

  constructor(props: TaskProps) {
    this.id = props.id;
    this.createdAt = props.createdAt;
    this.number = props.number;
    this.title = titleOf(props.title);
    this.description = props.description.trim().replace(/\r\n/g, "\n");
    this.label = props.label?.trim() ?? "";
    this.priority = props.priority ?? 0;
    this.due = props.due ?? "";
    this.steps = (props.steps ?? []).map((step) => ({ ...step, title: titleOf(step.title) }));
    this.cover = props.cover ?? "";
  }

  get completedSteps() {
    return this.steps.filter((step) => step.done).length;
  }

  withChanges(patch: Partial<TaskDetails>) {
    return new Task({ ...this, ...patch });
  }
}

export class BoardColumn {
  readonly id: string;
  title: string;
  readonly tasks: Task[];

  constructor(column: ColumnProps) {
    this.id = column.id;
    this.title = titleOf(column.title);
    this.tasks = column.tasks.map((task) => (task instanceof Task ? task : new Task(task)));
  }

  insert(task: Task, index = this.tasks.length) {
    this.tasks.splice(Math.max(0, index), 0, task);
  }

  rename(title: string) {
    this.title = titleOf(title);
  }
}

export const defaultTitle = "پروژهٔ تسک‌میت";

export class KanbanBoard {
  title: string;
  readonly columns: BoardColumn[];
  doneColumnId: string | null;
  private nextNumber: number;

  constructor(snapshot: BoardSnapshot) {
    if (!snapshot.columns.length) throw new Error("تخته باید دست‌کم یک ستون داشته باشد.");
    this.title = titleOf(snapshot.title ?? defaultTitle);
    this.columns = snapshot.columns.map((column) => new BoardColumn(column));
    const done = snapshot.doneColumnId === undefined ? "col-done" : snapshot.doneColumnId;
    this.doneColumnId = this.columns.find((column) => column.id === done)?.id ?? null;
    this.nextNumber = snapshot.nextNumber ?? 1;
    for (const { tasks } of this.columns) {
      for (const task of tasks) this.nextNumber = Math.max(this.nextNumber, task.number + 1);
    }
  }

  get total() {
    return this.columns.reduce((count, column) => count + column.tasks.length, 0);
  }

  get completed() {
    return this.columns.find((column) => column.id === this.doneColumnId)?.tasks.length ?? 0;
  }

  get firstOpenColumn() {
    return this.columns.find((column) => column.id !== this.doneColumnId) ?? this.columns[0];
  }

  column(id: string) {
    const column = this.columns.find((item) => item.id === id);
    if (!column) throw new Error("ستون پیدا نشد.");
    return column;
  }

  locateTask(id: string) {
    for (const column of this.columns) {
      const index = column.tasks.findIndex((task) => task.id === id);
      if (index !== -1) return { column, task: column.tasks[index], index };
    }
    return null;
  }

  rename(title: string) {
    this.title = titleOf(title);
  }

  addColumn(title: string) {
    const column = new BoardColumn({ id: uid("col"), title, tasks: [] });
    this.columns.push(column);
    return column;
  }

  moveColumn(id: string, offset: -1 | 1) {
    const index = this.columns.indexOf(this.column(id));
    const target = index + offset;
    if (target < 0 || target >= this.columns.length) return;
    const [column] = this.columns.splice(index, 1);
    this.columns.splice(target, 0, column);
  }

  removeColumn(id: string) {
    if (this.columns.length === 1) throw new Error("دست‌کم یک ستون باید روی تخته بماند.");
    this.columns.splice(this.columns.indexOf(this.column(id)), 1);
    if (id === this.doneColumnId) this.doneColumnId = null;
  }

  setDoneColumn(id: string) {
    this.doneColumnId = this.column(id).id;
  }

  addTask(columnId: string, details: Pick<TaskDetails, "title"> & Partial<TaskDetails>, index?: number) {
    const column = this.column(columnId);
    const task = new Task({
      description: "",
      ...details,
      id: uid("task"),
      number: this.nextNumber,
      createdAt: new Date().toISOString(),
    });
    this.nextNumber++;
    column.insert(task, index);
    return task;
  }

  updateTask(id: string, patch: Partial<TaskDetails>) {
    const location = this.locateTask(id);
    if (!location) throw new Error("کارت پیدا نشد.");
    location.column.tasks[location.index] = location.task.withChanges(patch);
  }

  removeTask(id: string) {
    const location = this.locateTask(id);
    if (location) location.column.tasks.splice(location.index, 1);
  }

  // Index is the final position in the destination after taking the card out.
  moveTask(id: string, columnId: string, index?: number) {
    const location = this.locateTask(id);
    if (!location) return;
    const target = this.column(columnId);
    location.column.tasks.splice(location.index, 1);
    target.insert(location.task, index);
  }

  toJSON(): BoardSnapshot {
    return {
      version: 1,
      title: this.title,
      columns: this.columns,
      nextNumber: this.nextNumber,
      doneColumnId: this.doneColumnId,
    };
  }

  // Columns own their order. Unchanged, immutable tasks can be shared with undo history.
  copy() {
    return new KanbanBoard(this.toJSON());
  }
}

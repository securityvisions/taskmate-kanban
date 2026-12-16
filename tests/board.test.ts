import { test } from "node:test";
import { quickAdd } from "../src/board/quickAdd.ts";
import assert from "node:assert/strict";
import { KanbanBoard, Task } from "../src/board/domain.ts";
import { isSnapshot, LocalStorageBoardRepository } from "../src/board/storage.ts";
import { createSeedBoard } from "../src/board/seed.ts";
import {
  dayKey,
  firstOfMonth,
  monthDay,
  monthLabel,
  normalize,
  offsetDay,
  shortDate,
} from "../src/board/format.ts";
import { arrowPosition, insertionIndex } from "../src/board/drag.ts";
import { matches, searchable, visibleTasks } from "../src/board/queries.ts";

const date = "2026-12-16";
const sample = () => new KanbanBoard(createSeedBoard(date));

test("Persian dates cross Nowruz, leap years, and Gregorian year boundaries", () => {
  assert.equal(monthDay("2025-03-20"), 30);
  assert.equal(monthLabel("2025-03-20"), "اسفند ۱۴۰۳");
  assert.equal(firstOfMonth("2025-03-20"), "2025-02-19");
  assert.equal(firstOfMonth("2025-03-24"), "2025-03-21");
  assert.equal(monthLabel("2025-03-21"), "فروردین ۱۴۰۴");
  assert.equal(offsetDay("2026-12-31", 1), "2027-01-01");
  assert.equal(shortDate("2025-03-20", "2025-03-21"), "دیروز");
  assert.equal(shortDate(date, date), "امروز");
  assert.equal(shortDate(offsetDay(date, 1), date), "فردا");
  assert.equal(dayKey(new Date(2027, 0, 5, 1)), "2027-01-05");
});

test("v1 boards load without overwriting names, identities, descriptions or ordering", () => {
  const old = {
    version: 1,
    columns: [
      {
        id: "col-a",
        title: "سفارشی",
        tasks: [{ id: "t", title: "کار من", number: 12, createdAt: date, description: "سطر اول\nسطر دوم" }],
      },
      { id: "col-done", title: "تمام", tasks: [] },
    ],
  };
  let raw = JSON.stringify(old);
  const repo = new LocalStorageBoardRepository({
    getItem: () => raw,
    setItem: (_key, value) => {
      raw = value;
    },
  });
  const board = repo.load()!;
  assert.equal(board.doneColumnId, "col-done");
  assert.equal(board.locateTask("t")?.task.description, "سطر اول\nسطر دوم");
  assert.equal(board.locateTask("t")?.task.priority, 0);
  assert.equal(board.columns[0].title, "سفارشی");
  board.updateTask("t", {
    label: "پژوهش",
    priority: 2,
    due: date,
    steps: [{ id: "one", title: "یک", done: true }],
  });
  board.moveTask("t", "col-done");
  repo.save(board);
  const restored = repo.load()!;
  assert.equal(restored.completed, 1);
  assert.equal(restored.locateTask("t")?.task.completedSteps, 1);
  assert.equal(restored.addTask("col-a", { title: "بعدی" }).number, 13);
});

test("editing a draft leaves the undo snapshot unchanged", () => {
  const before = sample();
  const after = before.copy();
  after.updateTask("task-8", { title: "  ویرایش    شده  " });
  after.column("col-todo").rename("جدید");
  after.moveTask("task-8", "col-done", 1);
  assert.equal(after.locateTask("task-8")?.index, 1);
  assert.equal(after.locateTask("task-8")?.task.title, "ویرایش شده");
  assert.equal(after.completed, before.completed + 1);
  assert.equal(before.locateTask("task-8")?.column.title, "برای انجام");
  assert.notEqual(before.locateTask("task-8")?.task.title, "ویرایش شده");
  assert.throws(() => after.moveTask("task-8", "missing"));
  assert.equal(after.total, before.total);
});

test("task numbers remain monotonic through deletions and serialization", () => {
  const board = sample();
  const added = board.addTask("col-todo", { title: "افزودن" });
  board.removeTask(added.id);
  const loaded = new KanbanBoard(JSON.parse(JSON.stringify(board)));
  assert.equal(loaded.addTask("col-todo", { title: "بعدی" }).number, added.number + 1);
  assert.throws(() => loaded.updateTask("task-8", { title: "   " }));
  assert.throws(() => loaded.addTask("col-todo", { title: " " }));
});

test("a completion column can be renamed, moved, deleted and reassigned", () => {
  const board = sample();
  board.column("col-done").rename("تمام");
  board.moveColumn("col-done", -1);
  assert.equal(board.columns[1].title, "تمام");
  assert.equal(board.completed, 3);
  board.removeColumn("col-done");
  assert.equal(board.doneColumnId, null);
  assert.equal(board.completed, 0);
  board.setDoneColumn("col-doing");
  assert.equal(board.completed, 2);
  board.removeColumn("col-todo");
  assert.throws(() => board.removeColumn("col-doing"));
  assert.throws(() => board.addColumn("  "));
});

test("malformed snapshots, duplicate IDs and impossible dates are rejected", () => {
  const input = createSeedBoard(date);
  assert.ok(isSnapshot(input));
  assert.ok(!isSnapshot({ version: 1, columns: [] }));
  for (const bad of [
    { title: " " },
    { id: "col-done" },
    { number: -1 },
    { steps: [null] },
    { priority: 5 },
    { due: "2025-02-29" },
    { cover: "unknown" },
  ]) {
    const copy = structuredClone(input);
    Object.assign(copy.columns[0].tasks[0], bad);
    assert.equal(isSnapshot(copy), false, JSON.stringify(bad));
  }
  let writes = 0;
  const repo = new LocalStorageBoardRepository({
    getItem: () => "{",
    setItem: () => {
      writes++;
    },
  });
  assert.throws(() => repo.load());
  assert.equal(writes, 0);
});

test("search accepts common Arabic letter forms, ZWNJ and Persian or Arabic numerals", () => {
  assert.equal(normalize(" طراحیِ كارت ها ۱۲٣"), normalize("طراحی کارت‌ها 123"));
  assert.ok(searchable(sample().locateTask("task-5")!.task, normalize("هويت بصري")));
  assert.ok(searchable(sample().locateTask("task-8")!.task, normalize("TM-۸")));
  assert.ok(searchable(sample().locateTask("task-8")!.task, normalize("ساخت اسلایدها")));
});

test("filtering and sorting do not mutate a board or include finished work in overdue", () => {
  const board = sample();
  const column = board.columns[0];
  const initial = [...column.tasks];
  const late = board.locateTask("task-1")!.task;
  assert.equal(matches(late, { period: "overdue" }, date, true), false);
  assert.equal(matches(late, { period: "overdue" }, date, false), true);
  const found = visibleTasks(column, { label: "طراحی", priority: 2 }, "due", date, false);
  assert.deepEqual(
    found.map((task) => task.number),
    [7],
  );
  assert.deepEqual(column.tasks, initial);
  const newTask = board.addTask(column.id, { title: "بدون موعد" }, 0);
  assert.equal(visibleTasks(column, {}, "due", date, false).at(-1), newTask);
  assert.ok(newTask instanceof Task);
});

test("a filtered drop uses a real slot and keeps hidden cards in order", () => {
  const board = sample();
  const column = board.columns[0];
  const lane = { column, tasks: [column.tasks[0], column.tasks[2]] };
  assert.equal(insertionIndex(lane, "task-5", 1), 2);
  board.moveTask("task-8", column.id, insertionIndex(lane, "task-8", 1));
  assert.deepEqual(
    column.tasks.map((task) => task.number),
    [7, 6, 8],
  );
});

test("keyboard move follows physical RTL directions, clamps positions and accepts empty columns", () => {
  const board = sample();
  const last = board.addColumn("خالی");
  const lanes = board.columns.map((column) => ({ column, tasks: column.tasks }));
  const initial = { keyboard: true, id: "task-8", columnId: "col-todo", index: 0 };
  assert.deepEqual(arrowPosition(lanes, initial, "ArrowRight"), initial);
  const mid = arrowPosition(lanes, initial, "ArrowLeft");
  assert.equal(mid.columnId, "col-doing");
  assert.equal(arrowPosition(lanes, mid, "ArrowDown").index, 1);
  const end = arrowPosition(lanes, { ...mid, columnId: "col-done", index: 2 }, "ArrowLeft");
  assert.equal(end.columnId, last.id);
  assert.equal(end.index, 0);
});

test("quick entry uses explicit Persian metadata, leaving ordinary prose and references untouched", () => {
  const parsed = quickAdd("مرور گزارش #پژوهش @پس‌فردا !فوری", "2026-12-31");
  assert.deepEqual(parsed.details, { title: "مرور گزارش", label: "پژوهش", due: "2027-01-02", priority: 3 });
  assert.deepEqual(parsed.tokens, { label: "#پژوهش", due: "@پس‌فردا", priority: "!فوری" });
  const literal = "فردا کارت #۱۲ را برای info@example.org بفرست !نامشخص @همکار";
  assert.equal(quickAdd(literal, date).details.title, literal);
  const custom = quickAdd("ارائه #مهندسی_نرم‌افزار !متوسط @امروز", date);
  assert.equal(custom.details.label, "مهندسی نرم‌افزار");
  assert.equal(custom.details.due, date);
  assert.equal(custom.details.priority, 2);
  assert.equal(quickAdd("#طراحي !زياد @فردا", date).details.title, "");
  assert.equal(quickAdd("یک #اول #دوم @فردا @امروز", date).details.title, "یک #دوم @امروز");
});

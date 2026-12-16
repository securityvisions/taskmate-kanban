import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Ellipsis,
  Layers2,
  PencilLine,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Action, Actions, Divider, IconButton } from "@/components/ui/controls";
import { ColumnMark, Count, PriorityMark, Tag } from "@/components/Marks";
import { useWorkspace } from "./context";
import type { BoardColumn, Task } from "./domain";
import { ChecklistSummary, CompleteButton, DueDate, TaskCard } from "./TaskCard";
import { faDigits, shortDate } from "./format";
import { priorities } from "./queries";
import { quickAdd, shortcuts } from "./quickAdd";
import type { Drag } from "./drag";
import { useCardMotion } from "./useCardMotion";

function Composer({ columnId, top, close }: { columnId: string; top: boolean; close: () => void }) {
  const { commit, reveal, today } = useWorkspace();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { details, tokens } = quickAdd(title, today);
  const hint = useId();
  const preview = {
    label: details.label,
    priority: priorities[details.priority],
    due: details.due && shortDate(details.due, today),
  };

  function toggleToken(token: string | undefined, example: string) {
    const words = title.trim().split(/\s+/).filter(Boolean);
    if (token) words.splice(words.indexOf(token), 1);
    else words.push(example);
    setTitle(words.join(" ") + (words.length ? " " : ""));
    input.current?.focus();
  }
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    input.current?.closest("form")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, []);
  return (
    <form
      className="composer"
      aria-label="افزودن سریع کارت"
      onSubmit={(event) => {
        event.preventDefault();
        if (!details.title) {
          setError(true);
          input.current?.focus();
          return;
        }
        let added = "";
        commit("کارت اضافه شد.", (draft) => {
          added = draft.addTask(columnId, { ...details, description }, top ? 0 : undefined).id;
        });
        close();
        reveal(columnId, added);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      }}
    >
      <input
        ref={input}
        maxLength={120}
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          setError(false);
        }}
        aria-label="عنوان کارت"
        aria-describedby={hint}
        placeholder="عنوان کارت…"
        aria-invalid={error}
      />
      {error && (
        <p role="alert" className="invalid">
          عنوان کارت را بنویسید.
        </p>
      )}
      <input
        value={description}
        aria-label="توضیح کوتاه"
        placeholder="توضیح کوتاه (اختیاری)"
        maxLength={400}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="quick-tokens">
        <span id={hint} className="sr-only">
          برای افزودن برچسب، موعد یا اولویت، میان‌برها را بنویسید یا انتخاب کنید.
        </span>
        {shortcuts.map(({ field, name, example }) => {
          const token = tokens[field];
          const action = token
            ? "حذف " + name + " " + preview[field]
            : "افزودن " + name + " " + example.slice(1);
          return (
            <button
              key={field}
              type="button"
              aria-label={action}
              title={action}
              aria-pressed={!!token}
              disabled={!token && title.trim().length + example.length + 2 > 120}
              onClick={() => toggleToken(token, example)}
            >
              <bdi className="truncate" dir="rtl">
                {token ? preview[field] : example}
              </bdi>
              {token && <X />}
            </button>
          );
        })}
      </div>
      <div>
        <button className="btn primary" type="submit">
          افزودن کارت
        </button>
        <button className="btn" type="button" onClick={close}>
          انصراف
        </button>
      </div>
    </form>
  );
}

export function ColumnActions({ column, add }: { column: BoardColumn; add?: () => void }) {
  const { board, open, commit, reveal } = useWorkspace();
  const index = board.columns.indexOf(column);
  function move(direction: -1 | 1) {
    commit("ترتیب ستون‌ها تغییر کرد.", (draft) => draft.moveColumn(column.id, direction));
    reveal(column.id);
  }
  return (
    <div className="lane-actions">
      {add && (
        <IconButton label={"افزودن کارت به ستون «" + column.title + "»"} onClick={add}>
          <Plus />
        </IconButton>
      )}
      <Actions
        label={"گزینه‌های ستون " + column.title}
        trigger={
          <button
            type="button"
            className="icon-button"
            title="گزینه‌های ستون"
            aria-label={"گزینه‌های ستون " + column.title}
          >
            <Ellipsis />
          </button>
        }
      >
        {!add && (
          <Action onClick={() => open({ kind: "task", columnId: column.id })}>
            <Plus /> کارت جدید در این ستون
          </Action>
        )}
        <Action onClick={() => open({ kind: "column", id: column.id })}>
          <PencilLine /> تغییر نام ستون
        </Action>
        {index > 0 && (
          <Action onClick={() => move(-1)}>
            <ArrowRight /> انتقال به راست
          </Action>
        )}
        {index < board.columns.length - 1 && (
          <Action onClick={() => move(1)}>
            <ArrowLeft /> انتقال به چپ
          </Action>
        )}
        {column.id !== board.doneColumnId && (
          <Action
            onClick={() =>
              commit("ستون کارهای انجام‌شده تغییر کرد.", (draft) => draft.setDoneColumn(column.id))
            }
          >
            <CheckCircle2 /> تعیین به‌عنوان ستون پایان
          </Action>
        )}
        <Action onClick={() => open({ kind: "column" })}>
          <Plus /> افزودن ستون
        </Action>
        <Divider />
        <Action
          className="remove"
          disabled={board.columns.length < 2}
          onClick={() => open({ kind: "column", id: column.id, remove: true })}
        >
          <Trash2 /> حذف ستون
        </Action>
      </Actions>
    </div>
  );
}

export interface Lane {
  column: BoardColumn;
  tasks: Task[];
}

interface LaneProps extends Lane {
  target: boolean;
  beforeId?: string;
  keyboardId?: string;
  onMove: (drag: Drag) => void;
  onHandleKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>, task: Task, columnId: string) => void;
}

export function ColumnLane({
  column,
  tasks,
  target,
  beforeId,
  keyboardId,
  onHandleKeyDown,
  onMove,
}: LaneProps) {
  const { board, view, setFilters, open, compact, celebration } = useWorkspace();
  const [composer, setComposer] = useState<"top" | "bottom" | null>(null);
  const { setNodeRef } = useDroppable({ id: column.id, data: { type: "lane" }, disabled: view === "list" });
  const done = column.id === board.doneColumnId;
  const items = useCardMotion(tasks, view + (compact ? "-compact" : ""));
  const close = () => {
    setComposer(null);
    requestAnimationFrame(() => {
      const buttons = items.current?.parentElement;
      const selector = composer === "top" ? ".lane-actions button" : ".add-task";
      buttons?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    });
  };
  return (
    <section
      ref={setNodeRef}
      className={"lane " + (target ? "drop-target" : "")}
      data-column={column.id}
      aria-label={"ستون " + column.title}
    >
      <div className="lane-head">
        <ColumnMark
          id={column.id}
          done={done}
          key={done ? celebration : 0}
          celebrate={done && celebration > 0}
        />
        <h2 title={column.title} className="truncate">
          {column.title}
        </h2>
        <Count value={tasks.length} />
        <ColumnActions column={column} add={() => setComposer("top")} />
      </div>
      <div className="lane-items" ref={items}>
        {composer === "top" && <Composer columnId={column.id} top close={close} />}
        {tasks.map((task, index) =>
          view === "board" ? (
            <TaskCard
              key={task.id}
              columnId={column.id}
              task={task}
              index={index}
              count={tasks.length}
              onMove={onMove}
              dropBefore={target && beforeId === task.id}
              keyboardLifted={keyboardId === task.id}
              onHandleKeyDown={(event) => onHandleKeyDown(event, task, column.id)}
            />
          ) : (
            <article key={task.id} data-task={task.id} className="list-row">
              <CompleteButton task={task} done={done} />
              <h3>
                <button
                  type="button"
                  aria-label={"ویرایش کارت " + task.title}
                  className="card-open"
                  onClick={() => open({ kind: "task", columnId: column.id, id: task.id })}
                >
                  <bdi>{task.title}</bdi>
                </button>
              </h3>
              <span>
                {task.label ? (
                  <Tag value={task.label} />
                ) : (
                  <span className="serial">#{faDigits(task.number)}</span>
                )}
              </span>
              <span>
                <ChecklistSummary task={task} columnId={column.id} />
              </span>
              <span>
                <DueDate task={task} done={done} />
              </span>
              <PriorityMark value={task.priority} />
            </article>
          ),
        )}
        {target && !beforeId && <span className="drop-last" />}
        {!tasks.length && !composer && (
          <div className="lane-empty">
            <Layers2 />
            {column.tasks.length ? (
              <>
                <p>کارتی با این فیلترها پیدا نشد.</p>
                <button type="button" className="btn" onClick={() => setFilters({})}>
                  <X /> پاک کردن فیلترها
                </button>
              </>
            ) : (
              <p>هنوز کارتی در این ستون نیست.</p>
            )}
          </div>
        )}
        {composer === "bottom" && <Composer columnId={column.id} top={false} close={close} />}
        {!composer && view === "board" && (
          <button type="button" className="add-task" onClick={() => setComposer("bottom")}>
            <Plus /> افزودن کارت
          </button>
        )}
      </div>
    </section>
  );
}

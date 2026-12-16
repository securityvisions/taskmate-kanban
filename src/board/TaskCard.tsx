import { useId, type KeyboardEventHandler } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useCombinedRefs } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, CalendarDays, Check, CheckCheck, GripVertical, ListChecks } from "lucide-react";
import { Pop } from "@/components/ui/controls";
import type { Drag } from "./drag";
import { Artwork, ColumnMark, PriorityMark, Tag } from "@/components/Marks";
import type { Task } from "./domain";
import { useWorkspace } from "./context";
import { faDigits, fullDate, shortDate } from "./format";

export function DueDate({ task, done }: { task: Task; done: boolean }) {
  const { today } = useWorkspace();
  if (!task.due) return null;
  const late = !done && task.due < today;
  return (
    <time
      dateTime={task.due}
      className={"due " + (late ? "late" : !done && task.due === today ? "today" : "")}
      title={fullDate(task.due)}
    >
      <CalendarDays />
      {late && <span className="sr-only">عقب‌افتاده </span>}
      {shortDate(task.due, today)}
    </time>
  );
}

export function ChecklistSummary({ task, columnId }: { task: Task; columnId: string }) {
  const { open } = useWorkspace();
  if (!task.steps.length) return null;
  const count = task.completedSteps;
  return (
    <button
      className={"checklist-summary " + (count === task.steps.length ? "all" : "")}
      type="button"
      aria-label={`${faDigits(count)}/${faDigits(task.steps.length)}، فهرست مراحل، ${faDigits(count)} از ${faDigits(task.steps.length)} مرحله انجام شده`}
      onClick={() => open({ kind: "task", columnId, id: task.id, focusSteps: true })}
    >
      <ListChecks />
      <bdi dir="ltr">
        {faDigits(count)}/{faDigits(task.steps.length)}
      </bdi>
      <span className="step-line">
        <i style={{ width: (count / task.steps.length) * 100 + "%" }} />
      </span>
    </button>
  );
}

export function CompleteButton({ task, done }: { task: Task; done: boolean }) {
  const { board, complete } = useWorkspace();
  if (!board.doneColumnId || board.columns.length < 2) return null;
  const label = done ? "بازگرداندن به ستون «" + board.firstOpenColumn.title + "»" : "انجام شد";
  return (
    <button
      className={"complete-button " + (done ? "completed" : "")}
      type="button"
      title={label}
      aria-label={label + "، " + task.title}
      onClick={(event) => {
        complete(task.id);
        if (event.detail === 0) {
          requestAnimationFrame(() => {
            const moved = document.querySelector<HTMLElement>(
              `[data-task="${CSS.escape(task.id)}"] .complete-button`,
            );
            (moved ?? document.querySelector<HTMLElement>(".create"))?.focus();
          });
        }
      }}
    >
      <span>{done ? <CheckCheck /> : <Check />}</span>
    </button>
  );
}

interface FaceProps {
  task: Task;
  columnId: string;
  overlay?: boolean;
}

export function CardFace({ task, columnId, overlay }: FaceProps) {
  const { board, open, compact } = useWorkspace();
  const done = board.doneColumnId === columnId;
  const detail = useId();
  const noMeta = !task.due && !task.steps.length;
  const title = <bdi>{task.title}</bdi>;
  return (
    <div className={"card-face " + (done ? "is-done " : "") + (compact ? "compact" : "")}>
      {!compact && task.cover && <Artwork cover={task.cover} />}
      <div className="card-content">
        <div className="card-top">
          {task.label ? <Tag value={task.label} /> : <bdi className="serial">#{faDigits(task.number)}</bdi>}
          <PriorityMark value={task.priority} />
        </div>
        <h3 className="task-title">
          {overlay ? (
            title
          ) : (
            <button
              type="button"
              className="card-open"
              aria-describedby={detail}
              aria-label={"ویرایش کارت " + task.title}
              onClick={() => open({ kind: "task", columnId, id: task.id })}
            >
              {title}
            </button>
          )}
        </h3>
        <div id={detail}>
          {!compact && task.description && (
            <p className="summary" dir="auto">
              {task.description}
            </p>
          )}
          <div className="task-meta">
            {noMeta && task.label && <span className="serial">#{faDigits(task.number)}</span>}
            <DueDate task={task} done={done} />
            {!overlay && <ChecklistSummary task={task} columnId={columnId} />}
            {!overlay && <CompleteButton task={task} done={done} />}
          </div>
        </div>
      </div>
    </div>
  );
}

interface TaskCardProps extends FaceProps {
  index: number;
  count: number;
  onMove: (drag: Drag) => void;
  keyboardLifted: boolean;
  onHandleKeyDown: KeyboardEventHandler<HTMLButtonElement>;
  dropBefore: boolean;
}

export function TaskCard({
  task,
  columnId,
  index,
  count,
  onMove,
  keyboardLifted,
  onHandleKeyDown,
  dropBefore,
}: TaskCardProps) {
  const { board } = useWorkspace();
  const { setNodeRef, setActivatorNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: task.id,
    data: { columnId },
    attributes: { roleDescription: "کارت جابه‌جاشدنی" },
  });
  const drop = useDroppable({ id: task.id, data: { type: "card", columnId } });
  const ref = useCombinedRefs(setNodeRef, drop.setNodeRef);
  return (
    <article
      ref={ref}
      data-task={task.id}
      className={`task-card ${isDragging || keyboardLifted ? "lifted" : ""} ${dropBefore ? "drop-before" : ""}`}
      onMouseDown={(event) => {
        if (
          (event.target as Element).closest(".card-open,.card-grip") ||
          !(event.target as Element).closest("button")
        ) {
          listeners?.onMouseDown?.(event);
        }
      }}
      onTouchStart={(event) => {
        if ((event.target as Element).closest(".card-open,.card-grip")) listeners?.onTouchStart?.(event);
      }}
    >
      <CardFace task={task} columnId={columnId} />
      <Pop
        label="جابه‌جایی کارت"
        className="move-picker"
        align="end"
        trigger={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            aria-pressed={isDragging || keyboardLifted}
            onKeyDown={onHandleKeyDown}
            className="card-grip"
            title="جابه‌جایی کارت"
            aria-label={"جابه‌جایی کارت " + task.title}
          >
            <GripVertical />
          </button>
        }
      >
        {(close) => {
          function choose(target: string, slot: number) {
            close();
            onMove({ id: task.id, columnId: target, index: slot, keyboard: false, fromMenu: true });
          }
          return (
            <>
              <div className="move-order">
                <button type="button" disabled={index === 0} onClick={() => choose(columnId, index - 1)}>
                  <ArrowUp /> بالاتر
                </button>
                <button
                  type="button"
                  disabled={index === count - 1}
                  onClick={() => choose(columnId, index + 1)}
                >
                  <ArrowDown /> پایین‌تر
                </button>
              </div>
              {board.columns.length > 1 && <p>انتقال به ستون</p>}
              {board.columns
                .filter((column) => column.id !== columnId)
                .map((column) => (
                  <button type="button" key={column.id} onClick={() => choose(column.id, 0)}>
                    <ColumnMark id={column.id} done={column.id === board.doneColumnId} />
                    <bdi className="truncate">{column.title}</bdi>
                  </button>
                ))}
              {count === 1 && board.columns.length === 1 && <p>فعلاً مقصد دیگری برای این کارت نیست.</p>}
            </>
          );
        }}
      </Pop>
    </article>
  );
}

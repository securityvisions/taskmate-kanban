import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  type Announcements,
  type CollisionDetection,
  DndContext,
  type DragMoveEvent,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { ColumnMark, Count } from "@/components/Marks";
import { useWorkspace } from "./context";
import { ColumnActions, ColumnLane, type Lane } from "./ColumnLane";
import type { Task } from "./domain";
import { arrowPosition, destinationTasks, type Drag, insertionIndex } from "./drag";
import { faDigits } from "./format";
import { visibleTasks } from "./queries";
import { CardFace } from "./TaskCard";

const instructions = {
  draggable:
    "برای برداشتن کارت، فاصله را بزنید. با کلیدهای جهت‌نما موقعیت آن را انتخاب کنید. برای رها کردن، دوباره فاصله و برای لغو، گریز را بزنید.",
};

const announcements: Announcements = {
  onDragStart: () => "کارت برداشته شد.",
  onDragOver: () => undefined,
  onDragEnd: () => "جابه‌جایی پایان یافت.",
  onDragCancel: () => "جابه‌جایی لغو شد.",
};

function LaneTab({ lane, current, onSelect }: { lane: Lane; current?: boolean; onSelect: () => void }) {
  const { board } = useWorkspace();
  const { column, tasks } = lane;
  const { setNodeRef, isOver } = useDroppable({
    id: "tab:" + column.id,
    data: { type: "tab", columnId: column.id },
  });
  return (
    <button
      type="button"
      ref={setNodeRef}
      aria-pressed={current}
      className={isOver ? "tab-target" : ""}
      onClick={onSelect}
    >
      <ColumnMark id={column.id} done={column.id === board.doneColumnId} />
      <span className="truncate">{column.title}</span>
      <Count value={tasks.length} />
    </button>
  );
}

function scrollToLane(id: string) {
  document.querySelector<HTMLElement>(`[data-column="${CSS.escape(id)}"]`)?.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    inline: "start",
    block: "nearest",
  });
}

export function BoardCanvas() {
  const { board, commit, view, filters, sort, today, setSort, reveal, setMobileColumn } = useWorkspace();
  const [drag, setDrag] = useState<Drag | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [overflow, setOverflow] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const lanes: Lane[] = useMemo(
    () =>
      board.columns.map((column) => ({
        column,
        tasks: visibleTasks(column, filters, sort, today, board.doneColumnId === column.id),
      })),
    [board, filters, sort, today],
  );
  const target = lanes.find((lane) => lane.column.id === drag?.columnId);
  const before = target && drag ? destinationTasks(target, drag.id)[drag.index] : undefined;
  const activeTask = drag && board.locateTask(drag.id);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  const identifyTab = useCallback(() => {
    const node = scroller.current;
    if (!node || !node.clientWidth) return;
    const mobile = matchMedia("(max-width: 650px)").matches;
    const index = Math.min(lanes.length - 1, Math.round(Math.abs(node.scrollLeft) / node.clientWidth));
    setOverflow(node.scrollWidth > node.clientWidth + 1);
    setActiveTab(mobile ? index : -1);
    setMobileColumn(mobile && view === "board" ? lanes[index].column.id : null);
  }, [lanes, view, setMobileColumn]);

  useEffect(() => {
    identifyTab();
    window.addEventListener("resize", identifyTab);
    return () => window.removeEventListener("resize", identifyTab);
  }, [identifyTab, view]);

  useEffect(() => {
    const tab = tabs.current?.children[activeTab];
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeTab]);

  useEffect(() => {
    if (!drag?.keyboard || !target) return;
    const lane = document.querySelector(`[data-column="${CSS.escape(target.column.id)}"]`);
    const element = lane?.querySelector(".drop-before,.drop-last") ?? lane;
    element?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }, [drag, target]);

  const collision = useCallback<CollisionDetection>(
    ({ pointerCoordinates, droppableRects, active, droppableContainers }) => {
      if (!pointerCoordinates) return [];
      const { x, y } = pointerCoordinates;
      const contains = (id: string) => {
        const rect = droppableRects.get(id);
        return (
          rect &&
          rect.width &&
          rect.height &&
          rect.left <= x &&
          rect.right >= x &&
          rect.top <= y &&
          rect.bottom >= y
        );
      };
      const tab = droppableContainers.find(
        (item) => item.data.current?.type === "tab" && contains(String(item.id)),
      );
      const lane = lanes.find(({ column }) =>
        tab ? column.id === tab.data.current?.columnId : contains(column.id),
      );
      if (!lane) return [];
      const tasks = destinationTasks(lane, String(active.id));
      const beforeIndex = tab
        ? 0
        : tasks.findIndex((task) => {
            const rect = droppableRects.get(task.id);
            return rect && y < rect.top + rect.height / 2;
          });
      const index = beforeIndex === -1 ? tasks.length : beforeIndex;
      return [
        { id: tab?.id ?? tasks[index]?.id ?? lane.column.id, data: { columnId: lane.column.id, index } },
      ];
    },
    [lanes],
  );

  function pointerMove(event: DragMoveEvent) {
    const slot = event.collisions?.[0]?.data;
    const columnId = slot?.columnId ?? "";
    const index = slot?.index ?? 0;
    setDrag((current) =>
      current && current.columnId === columnId && current.index === index
        ? current
        : { id: String(event.active.id), columnId, index, keyboard: false },
    );
  }

  function drop(position: Drag) {
    setDrag(null);
    const { id, columnId, index, keyboard } = position;
    const origin = board.locateTask(id);
    const lane = lanes.find((item) => item.column.id === columnId);
    if (!origin || !lane) return;
    const same = columnId === origin.column.id;
    if (same && lane.tasks.indexOf(origin.task) === index) return;
    const reorder = same && sort !== "manual";
    const message = reorder
      ? "ترتیب دستی کارت‌ها فعال شد."
      : same
        ? "ترتیب کارت‌ها تغییر کرد."
        : columnId === board.doneColumnId
          ? "کارت انجام شد."
          : `کارت به «${lane.column.title}» منتقل شد.`;
    commit(message, (draft) => {
      if (reorder) {
        // Preserve the current visible order when switching back to manual sorting.
        const visible = new Set(lane.tasks);
        let cursor = 0;
        const tasks = draft.column(columnId).tasks;
        tasks.forEach((task, i) => {
          if (visible.has(task)) tasks[i] = lane.tasks[cursor++];
        });
      }
      draft.moveTask(id, columnId, insertionIndex({ ...lane, column: draft.column(columnId) }, id, index));
    });
    if (reorder) setSort("manual");
    if (keyboard || !same || position.fromMenu) {
      reveal(columnId, id);
      if (keyboard)
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLElement>(`[data-task="${CSS.escape(id)}"] .card-grip`)
            ?.focus({ preventScroll: true }),
        );
    }
  }

  function handleKey(event: ReactKeyboardEvent<HTMLButtonElement>, task: Task, columnId: string) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const toggle = event.key === " " || event.key === "Enter";
    if (!drag) {
      if (!toggle) return;
      event.preventDefault();
      const index = lanes.find((lane) => lane.column.id === columnId)!.tasks.indexOf(task);
      setDrag({ id: task.id, columnId, index, keyboard: true });
    } else if (drag.keyboard) {
      if (event.key === "Tab") {
        setDrag(null);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (toggle && !event.repeat) drop(drag);
      else if (event.key === "Escape") {
        setDrag(null);
        event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
      } else if (event.key.startsWith("Arrow")) setDrag(arrowPosition(lanes, drag, event.key));
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      accessibility={{ announcements, screenReaderInstructions: instructions }}
      onDragStart={({ active }) =>
        setDrag({ id: String(active.id), columnId: "", index: 0, keyboard: false })
      }
      onDragMove={pointerMove}
      onDragOver={pointerMove}
      onDragCancel={() => setDrag(null)}
      onDragEnd={(event) => {
        const slot = event.collisions?.[0]?.data;
        if (slot)
          drop({ id: String(event.active.id), columnId: slot.columnId, index: slot.index, keyboard: false });
        else setDrag(null);
      }}
    >
      {view === "board" && (
        <div className={"lane-nav wrap" + (overflow ? " overflows" : "")}>
          <div className="lane-tabs" role="group" aria-label="رفتن به ستون" ref={tabs}>
            {lanes.map((lane, index) => (
              <LaneTab
                key={lane.column.id}
                lane={lane}
                current={activeTab < 0 ? undefined : index === activeTab}
                onSelect={() => scrollToLane(lane.column.id)}
              />
            ))}
          </div>
          <ColumnActions column={(lanes[activeTab] ?? lanes[0]).column} />
        </div>
      )}
      <div className="canvas wrap" data-view={view} data-dragging={drag ? "" : undefined}>
        <div className="canvas-scroll" ref={scroller} onScroll={identifyTab}>
          {lanes.map((lane) => (
            <ColumnLane
              key={lane.column.id}
              {...lane}
              onMove={drop}
              onHandleKeyDown={handleKey}
              target={target === lane}
              beforeId={before?.id}
              keyboardId={drag?.keyboard ? drag.id : undefined}
            />
          ))}
        </div>
      </div>
      <div className="sr-only" aria-live="assertive">
        {target && drag && `${target.column.title}، جایگاه ${faDigits(drag.index + 1)}`}
      </div>
      <DragOverlay dropAnimation={null} zIndex={80}>
        {activeTask && !drag.keyboard && (
          <div aria-hidden="true" className="moving">
            <CardFace overlay task={activeTask.task} columnId={activeTask.column.id} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

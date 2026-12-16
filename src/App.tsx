import { useCallback, useEffect, useRef, useState } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Check, CloudOff, Undo2, X } from "lucide-react";
import { Modal } from "@/components/ui/controls";
import { BoardCanvas } from "@/board/BoardCanvas";
import { BoardHeader } from "@/board/BoardHeader";
import { NameDialog } from "@/board/BoardDialogs";
import { Palette, Shortcuts } from "@/board/Commands";
import { TaskDialog } from "@/board/TaskDialog";
import { Toolbar } from "@/board/Toolbar";
import { type Panel, type Preferences, WorkspaceContext } from "@/board/context";
import { dayKey } from "@/board/format";
import type { Filters, Sort } from "@/board/queries";
import { useBoard } from "@/board/useBoard";
import { useKeyboardViewport } from "@/board/useKeyboardViewport";

const preferencesKey = "taskmate.preferences.v1";

function readPreferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(preferencesKey) ?? "{}");
    return {
      view: value.view === "list" ? "list" : "board",
      compact: value.compact === true,
      landscape: value.landscape !== false,
      singleKeys: value.singleKeys !== false,
    };
  } catch {
    return { view: "board", compact: false, landscape: true, singleKeys: true };
  }
}

function App() {
  useKeyboardViewport();
  const controller = useBoard();
  const { board, commit, undo, redo, notice, setNotice, saved } = controller;
  const [mobileColumn, setMobileColumn] = useState<string | null>(null);
  const newTaskColumn =
    board.columns.find((column) => column.id === mobileColumn)?.id ?? board.firstOpenColumn.id;
  const [today, setToday] = useState(() => dayKey());
  const [panel, setPanel] = useState<Panel | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  // A command can hand focus directly from search to an editor. Restore the
  // original trigger only after the whole chain of dialogs has closed.
  const open = useCallback(
    (next: Panel | null) => {
      if (next && !panel) {
        const node = document.activeElement;
        const menu = node?.closest('[role="menu"]');
        const trigger = menu
          ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(menu.id)}"]`)
          : null;
        returnTo.current = trigger ?? (node instanceof HTMLElement ? node : null);
      }
      setPanel(next);
    },
    [panel],
  );

  useEffect(() => {
    if (panel || !returnTo.current) return;
    const origin = returnTo.current;
    returnTo.current = null;
    const visible = origin.isConnected && origin !== document.body;
    (visible ? origin : document.querySelector<HTMLElement>(".create"))?.focus({ preventScroll: true });
  }, [panel]);
  const [prefs, setPrefs] = useState(readPreferences);
  const [sort, setSort] = useState<Sort>("manual");
  const [filters, setFilters] = useState<Filters>({});

  const preferences = useCallback((patch: Partial<Preferences>) => {
    setPrefs((previous) => ({ ...previous, ...patch }));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(preferencesKey, JSON.stringify(prefs));
    } catch {
      /* Keep the current view in memory. */
    }
  }, [prefs]);

  useEffect(() => {
    const update = () => setToday(dayKey());
    const interval = window.setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.repeat ||
        panel ||
        document.querySelector(".popup,.canvas[data-dragging]") ||
        (event.target as Element)?.closest("input,textarea,select,[contenteditable]")
      )
        return;
      const mod = event.metaKey || event.ctrlKey;
      if (!mod && !prefs.singleKeys) return;
      const { code } = event;
      if ((mod && code === "KeyK") || (!mod && event.key === "/")) open({ kind: "palette" });
      else if (mod && code === "KeyZ") event.shiftKey ? redo() : undo();
      else if (mod && code === "KeyY") redo();
      else if (!mod && code === "KeyN") open({ kind: "task", columnId: newTaskColumn });
      else if (!mod && code === "KeyV") preferences({ view: prefs.view === "board" ? "list" : "board" });
      else if (!mod && code === "KeyF") open({ kind: "focus" });
      else if (!mod && (event.key === "?" || event.key === "؟")) open({ kind: "shortcuts" });
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, [panel, open, undo, redo, newTaskColumn, prefs.view, prefs.singleKeys, preferences]);

  const reveal = useCallback(
    (columnId: string, taskId?: string) => {
      requestAnimationFrame(() => {
        const lane = document.querySelector<HTMLElement>(`[data-column="${CSS.escape(columnId)}"]`);
        const task = taskId && lane?.querySelector<HTMLElement>(`[data-task="${CSS.escape(taskId)}"]`);
        if (taskId && !task && Object.keys(filters).length)
          setNotice({ message: "این کارت با فیلترهای فعلی نمایش داده نمی‌شود.", undo: true });
        const element = task || lane;
        element?.scrollIntoView({
          block: "nearest",
          inline: "nearest",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      });
    },
    [filters, setNotice],
  );

  const complete = (id: string) => {
    const task = board.locateTask(id);
    if (!task || !board.doneColumnId) return;
    const done = task.column.id === board.doneColumnId;
    const target = done ? board.firstOpenColumn.id : board.doneColumnId;
    const message = done ? "کارت به «" + board.firstOpenColumn.title + "» برگشت." : "کارت انجام شد.";
    commit(message, (draft) => draft.moveTask(id, target, 0));
  };

  return (
    <DirectionProvider direction="rtl">
      <WorkspaceContext.Provider
        value={{
          ...controller,
          ...prefs,
          preferences,
          filters,
          setFilters,
          sort,
          setSort,
          today,
          open,
          reveal,
          complete,
          newTaskColumn,
          setMobileColumn,
        }}
      >
        <div className="workspace" inert={Boolean(panel)}>
          <BoardHeader focusOpen={panel?.kind === "focus"} />
          {!saved && (
            <p className="storage-error" role="alert">
              <CloudOff /> ذخیره در این مرورگر ممکن نیست. تغییرات فقط در همین صفحه می‌ماند.
            </p>
          )}
          <main>
            <Toolbar />
            <BoardCanvas />
          </main>
          {panel?.kind === "task" && <TaskDialog panel={panel} />}
          {(panel?.kind === "board" || panel?.kind === "column") && <NameDialog panel={panel} />}
          {panel?.kind === "palette" && <Palette />}
          {panel?.kind === "shortcuts" && <Shortcuts />}
          {panel?.kind === "film" && (
            <Modal title="از اولین کارت تا تحویل پروژه" className="film-modal" onClose={() => open(null)}>
              <video
                controls
                playsInline
                preload="none"
                dir="ltr"
                aria-label="فیلم معرفی تسک‌میت، همراه با موسیقی و بدون گفتار"
                poster={import.meta.env.BASE_URL + "film/poster-v2.webp"}
                src={import.meta.env.BASE_URL + "film/taskmate-v2.mp4"}
              />
            </Modal>
          )}
          <div className="notice-region" role="status">
            {notice && !panel && (
              <div className="notice">
                <Check />
                <span>{notice.message}</span>
                {notice.undo && (
                  <button type="button" className="btn" onClick={undo}>
                    <Undo2 /> واگرد
                  </button>
                )}
                <button
                  className="icon-button"
                  type="button"
                  aria-label="بستن پیام"
                  onClick={() => setNotice(null)}
                >
                  <X />
                </button>
              </div>
            )}
          </div>
        </div>
      </WorkspaceContext.Provider>
    </DirectionProvider>
  );
}

export default App;

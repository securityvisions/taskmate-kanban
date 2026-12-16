import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Choice, IconButton, Modal } from "@/components/ui/controls";
import { useWorkspace } from "./context";
import { clockText, faDigits } from "./format";

const key = "taskmate.focus.v1";
const lengths = [15, 25, 45];

interface Session {
  minutes: number;
  taskId: string;
  endsAt: number | null;
  remaining: number;
}

function fresh(minutes = 25, taskId = ""): Session {
  return { minutes, taskId, endsAt: null, remaining: minutes * 60 };
}

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      data &&
      lengths.includes(data.minutes) &&
      typeof data.taskId === "string" &&
      (data.endsAt === null || Number.isFinite(data.endsAt)) &&
      Number.isFinite(data.remaining) &&
      data.remaining >= 0 &&
      data.remaining <= data.minutes * 60
    )
      return data as Session;
  } catch {
    /* Timing still works within this tab. */
  }
  return fresh();
}

function seconds(session: Session) {
  return session.endsAt === null
    ? session.remaining
    : Math.min(session.minutes * 60, Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000)));
}

export function Focus({ visible }: { visible: boolean }) {
  const { board, open, complete, setNotice } = useWorkspace();
  const [session, setSession] = useState(restore);
  const [left, setLeft] = useState(() => seconds(session));
  const [selectReset, setSelectReset] = useState(false);
  const running = session.endsAt !== null && left > 0;
  const active = running || left < session.minutes * 60;
  const tasks = board.columns
    .filter((column) => column.id !== board.doneColumnId)
    .flatMap((column) => column.tasks);
  const task = tasks.find((item) => item.id === session.taskId);
  const completion = useRef<HTMLButtonElement>(null);

  function update(next: Session) {
    setLeft(seconds(next));
    setSession(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Storage is optional. */
    }
  }

  useEffect(() => {
    if (!visible) setSelectReset(false);
  }, [visible]);

  useEffect(() => {
    if (session.endsAt === null) return;
    function tick() {
      const remaining = seconds(session);
      if (!remaining) {
        update({ ...session, remaining: 0, endsAt: null });
        setNotice({ message: "زمان تمرکز تمام شد. وقت استراحت است.", undo: false });
      } else {
        setLeft(remaining);
      }
    }
    tick();
    const interval = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [session, setNotice]);

  function toggle() {
    const remaining = left || session.minutes * 60;
    update(
      running
        ? { ...session, endsAt: null, remaining: seconds(session) }
        : { ...session, endsAt: Date.now() + remaining * 1000, remaining },
    );
  }

  function reset() {
    update(fresh(session.minutes, task?.id));
    setSelectReset(false);
    completion.current?.focus();
  }

  return (
    <>
      <button
        type="button"
        className={"focus-control " + (active ? "active" : "")}
        aria-label={active ? "زمان تمرکز " + clockText(left) : "تمرکز"}
        onClick={() => open({ kind: "focus" })}
      >
        <Timer />
        {active ? <bdi dir="ltr">{clockText(left)}</bdi> : <span>تمرکز</span>}
      </button>
      {visible && (
        <Modal
          className="focus-modal"
          title={
            <>
              <Timer /> زمان تمرکز
            </>
          }
          onClose={() => open(null)}
        >
          <div className="focus-body modal-body">
            <div className="clock-scene">
              <div className="clock">
                <svg viewBox="0 0 204 204" aria-hidden="true">
                  <circle cx="102" cy="102" r="98" />
                  <circle
                    className="clock-progress"
                    cx="102"
                    cy="102"
                    r="98"
                    pathLength="100"
                    strokeDasharray="100"
                    strokeDashoffset={100 * (1 - left / (session.minutes * 60))}
                  />
                </svg>
                <strong dir="ltr" role="timer">
                  {clockText(left)}
                </strong>
                <span>
                  {!left ? "وقت استراحت" : running ? "در حال تمرکز" : active ? "متوقف شده" : "آمادهٔ شروع"}
                </span>
              </div>
            </div>
            <div className="lengths" role="group" aria-label="مدت تمرکز">
              {lengths.map((minutes) => (
                <button
                  type="button"
                  key={minutes}
                  aria-pressed={minutes === session.minutes}
                  disabled={active && left > 0}
                  onClick={() => update(fresh(minutes, task?.id))}
                >
                  {faDigits(minutes)} دقیقه
                </button>
              ))}
            </div>
            <Choice
              label="کارت تمرکز"
              value={task?.id ?? ""}
              values={["", ...tasks.map((item) => item.id)]}
              render={(id) => (
                <span className="truncate">
                  {tasks.find((item) => item.id === id)?.title ?? "تمرکز بدون کارت"}
                </span>
              )}
              onChange={(taskId) => update({ ...session, taskId })}
            />
            <div className="clock-actions">
              {selectReset ? (
                <>
                  <button type="button" className="btn secondary" onClick={() => setSelectReset(false)}>
                    انصراف
                  </button>
                  <button type="button" className="btn danger" onClick={reset}>
                    بازنشانی زمان‌سنج
                  </button>
                </>
              ) : (
                <>
                  <button ref={completion} className="btn primary" type="button" onClick={toggle}>
                    {running ? <Pause /> : <Play />}
                    {running ? "مکث" : !left ? "شروع دوباره" : active ? "ادامه" : "شروع تمرکز"}
                  </button>
                  {active && (
                    <IconButton
                      className="secondary"
                      label="بازنشانی زمان‌سنج"
                      onClick={() => (left ? setSelectReset(true) : reset())}
                    >
                      <RotateCcw />
                    </IconButton>
                  )}
                </>
              )}
            </div>
            {task && board.doneColumnId && (
              <button
                className="btn finish-task"
                type="button"
                onClick={() => {
                  complete(task.id);
                  update(fresh(session.minutes));
                  open(null);
                }}
              >
                {left ? <Check /> : <CheckCheck />} کار را انجام دادم
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

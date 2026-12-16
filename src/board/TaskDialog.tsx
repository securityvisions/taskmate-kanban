import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Image, ListChecks, PencilLine, Plus, Tag as TagIcon, Trash2, X } from "lucide-react";
import { Choice, IconButton, Modal, Pop } from "@/components/ui/controls";
import { Artwork, ColumnMark, CoverChoices, PriorityMark, Tag } from "@/components/Marks";
import { useWorkspace, type Panel } from "./context";
import { uid, type Step, type TaskDetails } from "./domain";
import { DuePicker } from "./Calendar";
import { faDigits } from "./format";
import { taskLabels } from "./queries";
import { quickAdd } from "./quickAdd";

function LabelPicker({ label, choose }: { label: string; choose: (next: string) => void }) {
  const { board } = useWorkspace();
  const [custom, setCustom] = useState("");
  return (
    <Pop
      align="start"
      className="label-picker"
      label="انتخاب برچسب"
      trigger={
        <button type="button" className="field-button" aria-label={"برچسب، " + (label || "بدون برچسب")}>
          {label ? (
            <Tag value={label} />
          ) : (
            <>
              <TagIcon /> بدون برچسب
            </>
          )}
        </button>
      }
    >
      {(close) => {
        function select(value: string) {
          choose(value);
          setCustom("");
          close();
        }
        return (
          <>
            <div>
              {taskLabels(board).map((name) => (
                <button type="button" key={name} aria-pressed={name === label} onClick={() => select(name)}>
                  <Tag value={name} />
                </button>
              ))}
            </div>
            <div className="new-label">
              <input
                type="text"
                maxLength={24}
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    event.stopPropagation();
                    if (custom.trim()) select(custom.trim());
                  }
                }}
                placeholder="برچسب دلخواه…"
                aria-label="برچسب دلخواه"
              />
              <button
                type="button"
                className="icon-button"
                disabled={!custom.trim()}
                onClick={() => select(custom.trim())}
                aria-label="افزودن برچسب"
              >
                <Plus />
              </button>
            </div>
            {label && (
              <button className="btn" type="button" onClick={() => select("")}>
                <X /> حذف برچسب
              </button>
            )}
          </>
        );
      }}
    </Pop>
  );
}

export function TaskDialog({ panel }: { panel: Extract<Panel, { kind: "task" }> }) {
  const { open, board, commit, reveal, today } = useWorkspace();
  const location = panel.id ? board.locateTask(panel.id) : null;
  const task = location?.task;
  const [columnId, setColumnId] = useState(panel.columnId);
  const [original] = useState<TaskDetails>(() => {
    if (!task)
      return { ...quickAdd(panel.title ?? "", today).details, description: "", steps: [], cover: "" };
    const { title, description, due, priority, label, steps, cover } = task;
    return { title, description, due, priority, label, steps, cover };
  });
  const [details, setDetails] = useState(original);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"delete" | "discard" | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const newStep = useRef<HTMLInputElement>(null);
  const cancelConfirm = useRef<HTMLButtonElement>(null);
  const dirty =
    columnId !== panel.columnId ||
    Boolean(pending.trim()) ||
    JSON.stringify(original) !== JSON.stringify(details);
  const update = (patch: Partial<TaskDetails>) => {
    setDetails((previous) => ({ ...previous, ...patch }));
    setError("");
    setConfirm(null);
  };
  const editStep = (id: string, patch: Partial<Step>) =>
    update({ steps: details.steps.map((step) => (step.id === id ? { ...step, ...patch } : step)) });

  function withPending() {
    return pending.trim()
      ? [...details.steps, { id: uid("step"), title: pending.trim(), done: false }]
      : details.steps;
  }

  function appendStep() {
    update({ steps: withPending() });
    setPending("");
    newStep.current?.focus();
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!details.title.trim()) {
      setError("عنوان کارت را بنویسید.");
      input.current?.focus();
      return;
    }
    if (details.steps.some((step) => !step.title.trim())) {
      setError("نام مرحلهٔ خالی را بنویسید یا آن را حذف کنید.");
      event.currentTarget.querySelector<HTMLInputElement>('.step input[aria-invalid="true"]')?.focus();
      return;
    }
    let id = task?.id;
    const final = { ...details, steps: withPending() };
    if (!task || dirty) {
      commit(task ? "تغییرات کارت ذخیره شد." : "کارت اضافه شد.", (draft) => {
        if (task) {
          draft.updateTask(task.id, final);
          if (columnId !== panel.columnId) draft.moveTask(task.id, columnId, 0);
        } else id = draft.addTask(columnId, final, 0).id;
      });
    }
    open(null);
    if (id && (!task || dirty)) reveal(columnId, id);
  }

  useEffect(() => {
    if (confirm) cancelConfirm.current?.focus();
  }, [confirm]);

  function close() {
    if (confirm) setConfirm(null);
    else if (dirty) setConfirm("discard");
    else open(null);
  }

  return (
    <Modal
      title={
        task ? (
          <>
            <PencilLine /> ویرایش کارت <bdi className="serial">#{faDigits(task.number)}</bdi>
          </>
        ) : (
          <>
            <Plus /> کارت جدید
          </>
        )
      }
      onClose={close}
      initialFocus={panel.focusSteps ? newStep : input}
      className="task-editor"
    >
      <form
        onSubmit={save}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.currentTarget.requestSubmit();
          }
        }}
      >
        <div className="modal-body editor-body">
          {details.cover && <Artwork cover={details.cover} />}
          <div className="title-block">
            <input
              ref={input}
              className="title-input"
              aria-label="عنوان کارت"
              placeholder="عنوان کارت…"
              maxLength={120}
              value={details.title}
              aria-invalid={Boolean(error && !details.title.trim())}
              onChange={(event) => update({ title: event.target.value })}
            />
            <textarea
              aria-label="توضیح کارت"
              placeholder="توضیحی بنویسید…"
              rows={2}
              maxLength={2400}
              value={details.description}
              onChange={(event) => update({ description: event.target.value })}
            />
          </div>
          {error && (
            <p className="invalid" role="alert">
              {error}
            </p>
          )}
          <div className="field-grid">
            <div className="property">
              <span>ستون</span>
              <Choice
                label="ستون"
                values={board.columns.map((item) => item.id)}
                value={columnId}
                onChange={setColumnId}
                render={(id) => (
                  <>
                    <ColumnMark id={id} done={board.doneColumnId === id} />
                    <span className="truncate">{board.column(id).title}</span>
                  </>
                )}
              />
            </div>
            <div className="property">
              <span>اولویت</span>
              <Choice
                label="اولویت"
                values={[0, 1, 2, 3] as const}
                value={details.priority}
                render={(level) => <PriorityMark value={level} text />}
                onChange={(priority) => update({ priority })}
              />
            </div>
            <div className="property">
              <span>موعد</span>
              <DuePicker value={details.due} choose={(due) => update({ due })} />
            </div>
            <div className="property">
              <span>برچسب</span>
              <LabelPicker label={details.label} choose={(label) => update({ label })} />
            </div>
          </div>
          <div className="steps">
            <div className="steps-title">
              <ListChecks /> مراحل کار
              {details.steps.length > 0 && (
                <small>
                  {faDigits(details.steps.filter((step) => step.done).length)} از{" "}
                  {faDigits(details.steps.length)}
                </small>
              )}
              <Pop
                label="تصویر روی کارت"
                className="cover-popup"
                trigger={
                  <button type="button" className="btn cover-button">
                    <Image /> {details.cover ? "تغییر تصویر" : "افزودن تصویر"}
                  </button>
                }
              >
                {(hide) => (
                  <CoverChoices
                    value={details.cover}
                    onChange={(cover) => {
                      update({ cover });
                      hide();
                    }}
                  />
                )}
              </Pop>
            </div>
            {details.steps.map((step, index) => (
              <div className="step" key={step.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={step.done}
                  aria-label={"انجام مرحلهٔ " + step.title}
                  onClick={() => editStep(step.id, { done: !step.done })}
                >
                  <span>{step.done && <Check />}</span>
                </button>
                <input
                  type="text"
                  value={step.title}
                  maxLength={100}
                  aria-invalid={!step.title.trim()}
                  aria-label={"مرحلهٔ " + faDigits(index + 1)}
                  onChange={(event) => editStep(step.id, { title: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.ctrlKey && !event.metaKey) {
                      event.preventDefault();
                      newStep.current?.focus();
                    }
                  }}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={"حذف مرحلهٔ " + step.title}
                  onClick={() => update({ steps: details.steps.filter((item) => item.id !== step.id) })}
                >
                  <X />
                </button>
              </div>
            ))}
            <div className="step new-step">
              <button className="icon-button" type="button" onClick={appendStep} aria-label="افزودن مرحله">
                <Plus />
              </button>
              <input
                ref={newStep}
                aria-label="مرحلهٔ جدید"
                value={pending}
                onChange={(event) => setPending(event.target.value)}
                maxLength={100}
                placeholder="افزودن مرحله…"
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.ctrlKey &&
                    !event.metaKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    appendStep();
                  }
                }}
              />
              {pending.trim() && (
                <button className="btn" type="button" onClick={appendStep}>
                  افزودن
                </button>
              )}
            </div>
          </div>
        </div>
        {confirm ? (
          <div className="modal-actions confirm-actions">
            <p role="alert">
              {confirm === "delete" ? "این کارت حذف شود؟" : "از تغییرات ذخیره‌نشده صرف‌نظر می‌کنید؟"}
            </p>
            <button
              type="button"
              ref={cancelConfirm}
              className="btn secondary"
              onClick={() => setConfirm(null)}
            >
              بازگشت
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                if (task && confirm === "delete")
                  commit("کارت حذف شد.", (draft) => draft.removeTask(task.id));
                open(null);
              }}
            >
              {confirm === "delete" ? "حذف کارت" : "خروج بدون ذخیره"}
            </button>
          </div>
        ) : (
          <div className="modal-actions">
            {task && (
              <IconButton className="remove" label="حذف کارت" onClick={() => setConfirm("delete")}>
                <Trash2 />
              </IconButton>
            )}
            <button type="button" className="btn secondary" onClick={close}>
              انصراف
            </button>
            <button type="submit" className="btn primary">
              <Check /> {task ? "ذخیره" : "افزودن کارت"}
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}

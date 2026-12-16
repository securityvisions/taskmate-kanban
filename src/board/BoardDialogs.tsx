import { useRef, useState } from "react";
import { Columns3, PencilLine, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/controls";
import { type Panel, useWorkspace } from "./context";
import { faDigits } from "./format";

export function NameDialog({ panel }: { panel: Panel & { kind: "column" | "board" } }) {
  const { open, board, commit, reveal } = useWorkspace();
  const isBoard = panel.kind === "board";
  const column = panel.kind === "column" && panel.id ? board.column(panel.id) : null;
  const remove = panel.kind === "column" && panel.remove;
  const [name, setName] = useState(column?.title ?? (isBoard ? board.title : ""));
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const close = () => open(null);
  const label = isBoard ? "نام تخته" : "نام ستون";

  if (column && remove)
    return (
      <Modal
        title={
          <>
            <Trash2 /> حذف ستون
          </>
        }
        onClose={close}
        className="small"
      >
        <div className="confirm-copy modal-body">
          <p>
            ستون «{column.title}»
            {column.tasks.length
              ? " و " + faDigits(column.tasks.length) + " کارت داخل آن حذف شوند؟"
              : " حذف شود؟"}
          </p>
          {column.id === board.doneColumnId && (
            <p>بعد از حذف، از منوی ستون دیگری آن را به‌عنوان ستون پایان انتخاب کنید.</p>
          )}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={close}>
            انصراف
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              commit("ستون حذف شد.", (draft) => draft.removeColumn(column.id));
              close();
            }}
          >
            حذف ستون
          </button>
        </div>
      </Modal>
    );

  const creating = !column && !isBoard;
  return (
    <Modal
      className="small"
      title={
        creating ? (
          <>
            <Columns3 /> ستون جدید
          </>
        ) : (
          <>
            <PencilLine /> تغییر {label}
          </>
        )
      }
      onClose={close}
      initialFocus={input}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) {
            setError(true);
            input.current?.focus();
            return;
          }
          if (creating) {
            let id = "";
            commit("ستون اضافه شد.", (draft) => {
              id = draft.addColumn(name).id;
            });
            reveal(id);
          } else if (name.trim() !== (column?.title ?? board.title)) {
            commit(label + " تغییر کرد.", (draft) =>
              column ? draft.column(column.id).rename(name) : draft.rename(name),
            );
          }
          close();
        }}
      >
        <div className="modal-body">
          <label className="field-label" htmlFor="edit-name">
            {label}
          </label>
          <input
            className="text-field"
            id="edit-name"
            maxLength={isBoard ? 58 : 30}
            value={name}
            ref={input}
            placeholder={isBoard ? "نام تخته" : "مثلاً در انتظار بازبینی"}
            aria-invalid={error}
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              setName(event.target.value);
              setError(false);
            }}
          />
          {error && (
            <p className="invalid" role="alert">
              {label} را بنویسید.
            </p>
          )}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={close}>
            انصراف
          </button>
          <button className="btn primary" type="submit">
            {creating ? "افزودن ستون" : "ذخیره"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

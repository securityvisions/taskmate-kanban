import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Columns3,
  CornerDownLeft,
  Keyboard,
  List,
  PencilLine,
  Plus,
  Redo2,
  Search,
  Timer,
  Undo2,
} from "lucide-react";
import { Modal } from "@/components/ui/controls";
import { ColumnMark } from "@/components/Marks";
import { useWorkspace } from "./context";
import { faDigits, normalize } from "./format";
import { searchable } from "./queries";

interface Command {
  label: string;
  icon: ReactNode;
  run: () => void;
  note?: string;
}

export function Palette() {
  const { board, newTaskColumn, open, preferences, view, undo, redo, canUndo, canRedo } = useWorkspace();
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const query = normalize(text);
  const tasks: Command[] = board.columns.flatMap((column) =>
    column.tasks
      .filter((task) => searchable(task, query))
      .map((task) => ({
        label: task.title,
        icon: <ColumnMark id={column.id} done={column.id === board.doneColumnId} />,
        note: column.title + " · " + faDigits(task.number),
        run: () => open({ kind: "task", columnId: column.id, id: task.id }),
      })),
  );
  const commands: Command[] = [
    { label: "افزودن ستون", icon: <Columns3 />, run: () => open({ kind: "column" }) },
    { label: "تغییر نام تخته", icon: <PencilLine />, run: () => open({ kind: "board" }) },
    { label: "زمان تمرکز", icon: <Timer />, run: () => open({ kind: "focus" }) },
    {
      label: view === "board" ? "نمایش فهرست" : "نمایش تخته",
      icon: view === "board" ? <List /> : <Columns3 />,
      run: () => {
        preferences({ view: view === "board" ? "list" : "board" });
        open(null);
      },
    },
    { label: "میان‌برهای صفحه‌کلید", icon: <Keyboard />, run: () => open({ kind: "shortcuts" }) },
  ];
  if (canUndo)
    commands.unshift({
      label: "واگرد آخرین تغییر",
      icon: <Undo2 />,
      run: () => {
        undo();
        open(null);
      },
    });
  if (canRedo)
    commands.unshift({
      label: "انجام دوباره",
      icon: <Redo2 />,
      run: () => {
        redo();
        open(null);
      },
    });
  const add: Command = {
    label: text.trim() ? "ساخت کارت «" + text.trim() + "»" : "کارت جدید",
    icon: <Plus />,
    run: () => open({ kind: "task", columnId: newTaskColumn, title: text.trim() }),
  };
  const options = query
    ? [...tasks, ...commands.filter((item) => normalize(item.label).includes(query)), add]
    : [add, ...commands, ...tasks];

  useEffect(() => {
    document.getElementById("command-" + index)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  return (
    <Modal
      title="جست‌وجو و فرمان‌ها"
      className="palette"
      onClose={() => open(null)}
      initialFocus={input}
      hideTitle
    >
      <div className="palette-input">
        <Search />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-autocomplete="list"
          aria-label="جست‌وجو در کارت‌ها و فرمان‌ها"
          aria-activedescendant={"command-" + index}
          value={text}
          maxLength={120}
          onChange={(event) => {
            setText(event.target.value);
            setIndex(0);
          }}
          placeholder="نام کارت، برچسب یا فرمان…"
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setIndex((index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
            }
            if (event.key === "Enter") {
              event.preventDefault();
              options[index]?.run();
            }
          }}
        />
      </div>
      {query && options.length === 1 && <p className="no-results">کارتی با این مشخصات پیدا نشد.</p>}
      <div id="search-results" role="listbox" aria-label="نتیجهٔ جست‌وجو" className="palette-results">
        {options.map((item, i) => (
          <button
            type="button"
            role="option"
            id={"command-" + i}
            key={i}
            tabIndex={-1}
            aria-selected={i === index}
            onPointerMove={() => setIndex(i)}
            onClick={item.run}
          >
            {item.icon}
            <bdi className="truncate">{item.label}</bdi>
            {item.note && <span className="truncate">{item.note}</span>}
          </button>
        ))}
      </div>
      <div className="palette-foot">
        <ArrowUp />
        <ArrowDown /> انتخاب <CornerDownLeft /> اجرا{" "}
      </div>
    </Modal>
  );
}

export function Shortcuts() {
  const { open, singleKeys, preferences } = useWorkspace();
  const modifier = navigator.platform.startsWith("Mac") ? "⌘" : "Ctrl";
  return (
    <Modal
      title={
        <>
          <Keyboard /> میان‌برهای صفحه‌کلید
        </>
      }
      onClose={() => open(null)}
      className="small"
    >
      <div className="modal-body">
        <label className="single-keys">
          <input
            type="checkbox"
            checked={singleKeys}
            onChange={(event) => preferences({ singleKeys: event.target.checked })}
          />
          فعال‌سازی میان‌برهای تک‌کلیدی
        </label>
        <dl className="shortcut-list">
          {[
            ["جست‌وجو و فرمان‌ها", modifier + " K"],
            ["کارت جدید", "N"],
            ["نمایش تخته یا فهرست", "V"],
            ["زمان تمرکز", "F"],
            ["واگرد", modifier + " Z"],
            ["انجام دوباره", modifier + " Shift Z"],
            ["ذخیرهٔ کارت", modifier + " ↵"],
            ["راهنمای میان‌برها", "?"],
          ]
            .filter(([, keys]) => singleKeys || keys.includes(" "))
            .map(([title, keys]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>
                  <kbd dir="ltr">{keys}</kbd>
                </dd>
              </div>
            ))}
        </dl>
      </div>
      <p className="drag-guide">
        برای جابه‌جایی کارت، روی دستگیرهٔ آن کلید فاصله را بزنید. با کلیدهای جهت‌نما مقصد را انتخاب کنید و
        دوباره فاصله را بزنید. برای لغو، کلید گریز را بزنید.
      </p>
    </Modal>
  );
}

import { ArrowDownWideNarrow, Check, Columns3, List, Plus, SlidersHorizontal, X } from "lucide-react";
import { Action, Actions, IconButton, Pop } from "@/components/ui/controls";
import { PriorityMark, Tag } from "@/components/Marks";
import { type Filters, periods, priorities, sorts, type Sort, taskLabels } from "./queries";
import { useWorkspace } from "./context";
import { faDigits } from "./format";

function FilterPicker({ close }: { close: () => void }) {
  const { board, filters, setFilters } = useWorkspace();
  function toggle<K extends keyof Filters>(type: K, value: Filters[K]) {
    const next = { ...filters };
    if (next[type] === value) delete next[type];
    else next[type] = value;
    setFilters(next);
  }
  return (
    <>
      <div className="filter-head">
        <strong>فیلتر کارت‌ها</strong>
        <button type="button" onClick={() => setFilters({})}>
          پاک کردن همه
        </button>
      </div>
      <fieldset>
        <legend>موعد</legend>
        {(Object.keys(periods) as (keyof typeof periods)[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filters.period === key}
            onClick={() => toggle("period", key)}
          >
            {periods[key]}
          </button>
        ))}
      </fieldset>
      <fieldset>
        <legend>اولویت</legend>
        {([3, 2, 1, 0] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filters.priority === key}
            onClick={() => toggle("priority", key)}
          >
            <PriorityMark value={key} text />
          </button>
        ))}
      </fieldset>
      <fieldset>
        <legend>برچسب</legend>
        {taskLabels(board).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filters.label === value}
            onClick={() => toggle("label", value)}
          >
            <Tag value={value} />
          </button>
        ))}
      </fieldset>
      <button className="btn secondary" type="button" onClick={close}>
        نمایش نتیجه
      </button>
    </>
  );
}

export function Toolbar() {
  const { view, preferences, open, newTaskColumn, filters, setFilters, sort, setSort } = useWorkspace();
  const count = Object.keys(filters).length;
  return (
    <>
      <div className="toolbar wrap">
        <div className="view-switch" role="group" aria-label="نوع نمایش">
          <button
            type="button"
            aria-pressed={view === "board"}
            onClick={() => preferences({ view: "board" })}
          >
            <Columns3 /> تخته
          </button>
          <button type="button" aria-pressed={view === "list"} onClick={() => preferences({ view: "list" })}>
            <List /> فهرست
          </button>
        </div>
        <span className="tools-divider" />
        <button type="button" className="btn new-column" onClick={() => open({ kind: "column" })}>
          <Plus /> ستون جدید
        </button>
        <div className="tools">
          <Actions
            label="مرتب‌سازی کارت‌ها"
            trigger={
              <button
                type="button"
                className={"btn tool " + (sort === "manual" ? "" : "selected")}
                aria-label={sort === "manual" ? "مرتب‌سازی کارت‌ها" : "مرتب‌سازی، " + sorts[sort]}
              >
                <ArrowDownWideNarrow />
                <span>{sort === "manual" ? "مرتب‌سازی" : sorts[sort]}</span>
              </button>
            }
          >
            {(Object.keys(sorts) as Sort[]).map((key) => (
              <Action key={key} onClick={() => setSort(key)}>
                {sorts[key]}
                {sort === key && <Check className="selection" />}
              </Action>
            ))}
          </Actions>
          <Pop
            label="فیلتر کارت‌ها"
            className="filter-picker"
            trigger={
              <button
                type="button"
                className={"btn tool " + (count ? "selected" : "")}
                aria-label={count ? "فیلتر " + faDigits(count) + "، فیلتر کارت‌ها" : "فیلتر کارت‌ها"}
              >
                <SlidersHorizontal />
                <span>فیلتر</span>
                {count > 0 && <b>{faDigits(count)}</b>}
              </button>
            }
          >
            {(close) => <FilterPicker close={close} />}
          </Pop>
          <button
            type="button"
            className="btn primary create"
            onClick={() => open({ kind: "task", columnId: newTaskColumn })}
          >
            <Plus /> کارت جدید
          </button>
        </div>
      </div>
      {(count > 0 || sort !== "manual") && (
        <div className="active-filters wrap">
          {sort !== "manual" && (
            <button type="button" onClick={() => setSort("manual")}>
              <X />
              {sorts[sort]}
            </button>
          )}
          {(Object.keys(filters) as (keyof Filters)[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                const next = { ...filters };
                delete next[key];
                setFilters(next);
              }}
            >
              <X />
              {key === "label"
                ? filters.label
                : key === "period"
                  ? periods[filters.period!]
                  : filters.priority
                    ? "اولویت " + priorities[filters.priority]
                    : priorities[0]}
            </button>
          ))}
          {count > 1 && (
            <IconButton label="حذف همهٔ فیلترها" onClick={() => setFilters({})}>
              <X />
            </IconButton>
          )}
        </div>
      )}
    </>
  );
}

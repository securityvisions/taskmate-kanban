import { useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Pop } from "@/components/ui/controls";
import { useWorkspace } from "./context";
import {
  faDigits,
  firstOfMonth,
  fullDate,
  localDay,
  monthDay,
  monthLabel,
  offsetDay,
  shortDate,
} from "./format";

const week = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

function saturdayIndex(date: string) {
  return (localDay(date).getDay() + 1) % 7;
}

interface Props {
  value: string;
  choose: (value: string) => void;
}

function Calendar({ value, choose }: Props) {
  const { today } = useWorkspace();
  const [active, setActive] = useState(value || today);
  const grid = useRef<HTMLDivElement>(null);
  const start = firstOfMonth(active);
  const following = firstOfMonth(offsetDay(start, 31));
  const days = monthDay(offsetDay(following, -1));
  const gap = saturdayIndex(start);

  function changeMonth(direction: number) {
    const next = direction > 0 ? following : firstOfMonth(offsetDay(start, -1));
    const last = direction > 0 ? offsetDay(firstOfMonth(offsetDay(next, 31)), -1) : offsetDay(start, -1);
    setActive(offsetDay(next, Math.min(monthDay(active), monthDay(last)) - 1));
  }

  function navigate(event: KeyboardEvent) {
    const shifts: Record<string, number> = {
      ArrowLeft: 1,
      ArrowRight: -1,
      ArrowDown: 7,
      ArrowUp: -7,
      Home: -saturdayIndex(active),
      End: 6 - saturdayIndex(active),
    };
    if (event.key === "PageUp") changeMonth(-1);
    else if (event.key === "PageDown") changeMonth(1);
    else if (event.key in shifts) setActive(offsetDay(active, shifts[event.key]));
    else return;
    event.preventDefault();
    requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus());
  }

  return (
    <>
      <div className="calendar-title">
        <button type="button" aria-label="ماه قبل" className="icon-button" onClick={() => changeMonth(-1)}>
          <ChevronRight />
        </button>
        <strong aria-live="polite">{monthLabel(start)}</strong>
        <button type="button" aria-label="ماه بعد" className="icon-button" onClick={() => changeMonth(1)}>
          <ChevronLeft />
        </button>
      </div>
      <div className="calendar-grid" ref={grid} onKeyDown={navigate}>
        {week.map((name) => (
          <span key={name} title={name}>
            {name.slice(0, 1)}
          </span>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = offsetDay(start, i);
          return (
            <button
              type="button"
              key={date}
              style={i === 0 ? { gridColumnStart: gap + 1 } : undefined}
              aria-pressed={value === date}
              aria-current={today === date ? "date" : undefined}
              aria-label={fullDate(date)}
              tabIndex={active === date ? 0 : -1}
              onFocus={() => setActive(date)}
              onClick={() => choose(date)}
            >
              {faDigits(i + 1)}
            </button>
          );
        })}
      </div>
      <div className="calendar-footer">
        <button type="button" onClick={() => choose(today)}>
          امروز
        </button>
        <button type="button" onClick={() => choose(offsetDay(today, 1))}>
          فردا
        </button>
        {value && (
          <button type="button" onClick={() => choose("")}>
            <X /> حذف موعد
          </button>
        )}
      </div>
    </>
  );
}

export function DuePicker({ value, choose }: Props) {
  const { today } = useWorkspace();
  return (
    <Pop
      className="calendar"
      label="انتخاب موعد"
      align="start"
      trigger={
        <button type="button" className="field-button" title={value ? fullDate(value) : undefined}>
          <CalendarDays />
          <span className="sr-only">موعد </span>
          {value ? shortDate(value, today) : "بدون موعد"}
        </button>
      }
    >
      {(close) => (
        <Calendar
          value={value}
          choose={(date) => {
            choose(date);
            close();
          }}
        />
      )}
    </Pop>
  );
}

import {
  CalendarDays,
  Check,
  CheckCheck,
  CloudOff,
  Image,
  Keyboard,
  LayoutList,
  PencilLine,
  CirclePlay,
  Plus,
  Redo2,
  Search,
  Settings,
  Undo2,
} from "lucide-react";
import { Action, Actions, Divider, IconButton } from "@/components/ui/controls";
import { Logo } from "@/components/Marks";
import { useWorkspace } from "./context";
import { faDigits, fullDate } from "./format";
import { Focus } from "./Focus";

const stars = Array.from({ length: 65 }, (_, index) => ({
  left: ((index * 79.07) % 100) + "%",
  top: ((index * 17.37) % 56) + "%",
  opacity: 0.28 + (index % 5) * 0.12,
  animationDelay: -index * 0.73 + "s",
}));

function NightSky({ fraction, celebration }: { fraction: number; celebration: number }) {
  // The illuminated part grows with the fraction of cards in the completed column.
  const inner = 1 - 2 * fraction;
  return (
    <div aria-hidden="true" className="night-sky">
      <div className="mountain" />
      <div className="stars">
        {stars.map((style, index) => (
          <i style={style} key={index} />
        ))}
      </div>
      <svg className="moon" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="17" fill="#f1f5f9" opacity=".12" />
        <path
          fill="#fff7ef"
          d={`M20 3 A17 17 0 0 1 20 37 A${Math.abs(inner) * 17} 17 0 0 ${inner < 0 ? 1 : 0} 20 3Z`}
        />
      </svg>
      {celebration > 0 && <span key={celebration} className="comet" />}
    </div>
  );
}

export function BoardHeader({ focusOpen }: { focusOpen: boolean }) {
  const {
    board,
    saved,
    open,
    today,
    celebration,
    preferences,
    compact,
    landscape,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useWorkspace();
  const fraction = board.total ? board.completed / board.total : 0;
  const percent = Math.round(fraction * 100);
  return (
    <header className={"masthead " + (landscape ? "" : "plain")}>
      {landscape && <NightSky fraction={fraction} celebration={celebration} />}
      <div className="nav-border">
        <div className="wrap navbar">
          <div className="brand">
            <Logo />
            <span>تسک‌میت</span>
          </div>
          <span className="nav-divider" />
          <span className="date">
            <CalendarDays />
            <time dateTime={today}>{fullDate(today)}</time>
          </span>
          <div className="nav-actions">
            <button
              className="search-box"
              onClick={() => open({ kind: "palette" })}
              aria-keyshortcuts="Control+k Meta+k"
            >
              <Search />
              <span>جست‌وجو در تخته</span>
              <kbd dir="ltr">{navigator.platform.startsWith("Mac") ? "⌘ K" : "Ctrl K"}</kbd>
            </button>
            <button
              className="film-trigger"
              title="تماشای فیلم"
              aria-label="تماشای فیلم"
              aria-haspopup="dialog"
              onClick={() => open({ kind: "film" })}
            >
              <CirclePlay aria-hidden="true" /> <span>تماشای فیلم</span>
            </button>
            <Focus visible={focusOpen} />
            <a
              className="icon-button nav-github"
              href="https://github.com/securityvisions/taskmate-kanban"
              target="_blank"
              rel="noopener noreferrer"
              title="مخزن گیت‌هاب پروژه"
              aria-label="مخزن گیت‌هاب پروژه"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.89-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
              </svg>
            </a>
            <Actions
              label="تنظیمات تخته"
              trigger={
                <button
                  type="button"
                  className="icon-button nav-settings"
                  title="تنظیمات تخته"
                  aria-label="تنظیمات تخته"
                >
                  <Settings />
                </button>
              }
            >
              <Action onClick={() => open({ kind: "board" })}>
                <PencilLine /> تغییر نام تخته
              </Action>
              <Action onClick={() => open({ kind: "column" })}>
                <Plus /> افزودن ستون
              </Action>
              <Divider />
              <Action onClick={() => preferences({ compact: !compact })}>
                <LayoutList /> کارت‌های فشرده {compact && <Check className="selection" />}
              </Action>
              <Action onClick={() => preferences({ landscape: !landscape })}>
                <Image /> منظرهٔ تخته {landscape && <Check className="selection" />}
              </Action>
              <Divider />
              <Action disabled={!canUndo} onClick={undo}>
                <Undo2 /> واگرد
              </Action>
              <Action disabled={!canRedo} onClick={redo}>
                <Redo2 /> انجام دوباره
              </Action>
              <Action onClick={() => open({ kind: "shortcuts" })}>
                <Keyboard /> میان‌برهای صفحه‌کلید
              </Action>
              <Divider />
              <span className="menu-note">
                {saved ? (
                  <>
                    <CheckCheck /> ذخیره‌شده در این مرورگر
                  </>
                ) : (
                  <>
                    <CloudOff /> ذخیره‌سازی در دسترس نیست
                  </>
                )}
              </span>
            </Actions>
          </div>
        </div>
      </div>
      <div className="wrap heading">
        <div className="board-name">
          <h1 title={board.title}>
            <bdi>{board.title}</bdi>
          </h1>
          <IconButton label="تغییر نام تخته" className="rename" onClick={() => open({ kind: "board" })}>
            <PencilLine />
          </IconButton>
        </div>
        {board.doneColumnId ? (
          <div className="progress-line">
            <span>
              {board.total
                ? faDigits(board.completed) + " از " + faDigits(board.total) + " کارت انجام شده"
                : "تخته هنوز خالی است"}
            </span>
            <span className="progress" role="progressbar" aria-label="پیشرفت تخته" aria-valuenow={percent}>
              <i style={{ width: percent + "%" }} />
            </span>
            <strong>{faDigits(percent)}٪</strong>
          </div>
        ) : (
          <p className="progress-line">
            {faDigits(board.total)} کارت در {faDigits(board.columns.length)} ستون
          </p>
        )}
      </div>
    </header>
  );
}

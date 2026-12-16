import { useId } from "react";
import { Check, CircleDashed, CircleDot } from "lucide-react";
import { covers, type Cover, type Priority } from "@/board/domain";
import { labels, priorities } from "@/board/queries";
import { faDigits } from "@/board/format";
import alborz from "@/assets/alborz.webp";
import silk from "@/assets/silk.webp";
import lut from "@/assets/lut.webp";

export function Logo({ mono = false }: { mono?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 42 36" aria-hidden="true" className="logo">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".85" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset=".55" stopColor="#e2e8f0" />
          <stop offset="1" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      <g fill={mono ? "currentColor" : "url(#" + id + ")"}>
        <path d="M1.6 16.1c-.9-1.4.1-3.1 1.7-3.1h5.1c1.4 0 2.3.5 3 1.7l3.3 5.2 10.1-16A3.9 3.9 0 0 1 28.1 2h5.7c1.4 0 2.2 1.5 1.5 2.7L18.8 31a4.75 4.75 0 0 1-8.1 0Z" />
        <path
          d="M23.8 29.9 34 13.8a3.9 3.9 0 0 1 3.3-1.8h2.3c1.5 0 2.2 1.6 1.5 2.8L30.6 31.4a4 4 0 0 1-3.4 1.9h-1.6c-1.8 0-2.7-1.9-1.8-3.4"
          opacity=".76"
        />
      </g>
    </svg>
  );
}

export function ColumnMark({ id, done, celebrate }: { id: string; done: boolean; celebrate?: boolean }) {
  if (done)
    return (
      <span aria-hidden="true" className={"column-mark done" + (celebrate ? " celebrate" : "")}>
        <Check />
      </span>
    );
  if (id === "col-doing") return <span aria-hidden="true" className="column-mark doing" />;
  return (
    <span aria-hidden="true" className={"column-mark " + (id === "col-todo" ? "todo" : "extra")}>
      {id === "col-todo" ? <CircleDashed /> : <CircleDot />}
    </span>
  );
}

export function PriorityMark({ value, text = false }: { value: Priority; text?: boolean }) {
  const name = value === 0 ? priorities[value] : "اولویت " + priorities[value];
  return (
    <span className="priority" title={name} data-level={value}>
      <span className="bars" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <i key={n} className={value >= n ? "filled" : ""} />
        ))}
      </span>
      <span className={text ? "" : "sr-only"}>{text ? priorities[value] : name}</span>
    </span>
  );
}

export function Tag({ value }: { value: string }) {
  return (
    <span className="tag" data-label={labels.indexOf(value)}>
      <bdi>{value}</bdi>
    </span>
  );
}

export const coverNames = ["بدون تصویر", "ابریشم", "کویر لوت", "البرز", "مدار", "دریا"];

export function Artwork({ cover }: { cover: Cover }) {
  const image = { silk, lut, alborz, sea: "", grid: "", "": "" }[cover];
  return (
    <span className={"artwork " + cover} aria-hidden="true">
      {image && <img draggable="false" src={image} alt="" />}
      {cover === "silk" && <Logo mono />}
      {cover === "grid" && (
        <svg viewBox="0 0 360 100" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 28 }, (_, i) => (
            <ellipse
              key={i}
              cx={115 + i * 5}
              cy="52"
              rx="40"
              ry="79"
              fill="none"
              stroke="currentColor"
              strokeWidth=".8"
              transform={`rotate(${i * 5 - 50} ${115 + i * 5} 52)`}
            />
          ))}
        </svg>
      )}
    </span>
  );
}

export function CoverChoices({ value, onChange }: { value: Cover; onChange: (cover: Cover) => void }) {
  return (
    <div className="cover-choices">
      {covers.map((cover, index) => (
        <button
          type="button"
          key={cover}
          onClick={() => onChange(cover)}
          aria-pressed={value === cover}
          aria-label={coverNames[index]}
          title={coverNames[index]}
        >
          {cover ? <Artwork cover={cover} /> : <span>بدون تصویر</span>}
          {value === cover && <Check />}
        </button>
      ))}
    </div>
  );
}

export function Count({ value }: { value: number }) {
  return <span className="count">{faDigits(value)}</span>;
}

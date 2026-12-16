import type { Priority } from "./domain.ts";
import { normalize, offsetDay } from "./format.ts";
import { labels } from "./queries.ts";

const dates = new Map([
  ["امروز", 0],
  ["فردا", 1],
  ["پسفردا", 2],
]);
const levels = new Map<string, Priority>([
  ["کم", 1],
  ["متوسط", 2],
  ["زیاد", 3],
  ["فوری", 3],
]);

export const shortcuts = [
  { field: "label", name: "برچسب", example: "#طراحی" },
  { field: "due", name: "موعد", example: "@فردا" },
  { field: "priority", name: "اولویت", example: "!زیاد" },
] as const;

// Only interpret standalone, explicit markers. A normal date, a reference
// such as #۱۲, or an address containing @ must stay in the card title.
export function quickAdd(value: string, today: string) {
  const tokens: Partial<Record<(typeof shortcuts)[number]["field"], string>> = {};
  let label = "";
  let priority: Priority = 0;
  let due = "";
  const words: string[] = [];
  for (const token of value.trim().split(/\s+/)) {
    const raw = token.slice(1);
    const key = normalize(raw);
    const offset = dates.get(key);
    const level = levels.get(key);
    if (!due && token.startsWith("@") && offset !== undefined) {
      due = offsetDay(today, offset);
      tokens.due = token;
    } else if (!priority && token.startsWith("!") && level) {
      priority = level;
      tokens.priority = token;
    } else if (
      !label &&
      token.startsWith("#") &&
      raw.length <= 24 &&
      /^\p{L}[\p{L}\p{N}\p{M}_\u200c-]*$/u.test(raw)
    ) {
      const text = raw.replaceAll("_", " ");
      label = labels.find((name) => normalize(name) === normalize(text)) ?? text;
      tokens.label = token;
    } else if (token) words.push(token);
  }
  return { details: { title: words.join(" "), label, due, priority }, tokens };
}

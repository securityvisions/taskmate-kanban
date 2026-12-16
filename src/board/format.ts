const digits = "۰۱۲۳۴۵۶۷۸۹";
export function faDigits(value: number | string) {
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

export function normalize(text: string) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/[\p{M}\s\u200c\u200dـ]/gu, "");
}

export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function localDay(date: string) {
  return new Date(date + "T12:00:00");
}

export function offsetDay(date: string, count: number) {
  const result = localDay(date);
  result.setDate(result.getDate() + count);
  return dayKey(result);
}

const month = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long" });
const year = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" });
const day = new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", { day: "numeric" });
const weekday = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long" });

export function monthDay(date: string) {
  return Number(day.format(localDay(date)));
}

export function firstOfMonth(date: string) {
  return offsetDay(date, 1 - monthDay(date));
}

export function monthLabel(date: string) {
  return month.format(localDay(date)) + " " + year.format(localDay(date));
}

export function fullDate(date: string) {
  return weekday.format(localDay(date)) + "، " + faDigits(monthDay(date)) + " " + monthLabel(date);
}

export function shortDate(date: string, today: string) {
  if (date === today) return "امروز";
  if (date === offsetDay(today, 1)) return "فردا";
  if (date === offsetDay(today, -1)) return "دیروز";
  const value = localDay(date);
  const suffix = year.format(value) !== year.format(localDay(today)) ? " " + year.format(value) : "";
  return faDigits(monthDay(date)) + " " + month.format(value) + suffix;
}

export function clockText(seconds: number) {
  return faDigits(
    String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"),
  );
}

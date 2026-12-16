import type { BoardSnapshot, TaskProps } from "./domain.ts";
import { dayKey, offsetDay } from "./format.ts";

export function createSeedBoard(today = dayKey()): BoardSnapshot {
  const task = (number: number, title: string, details: Partial<TaskProps>): TaskProps => ({
    id: "task-" + number,
    number,
    title,
    description: "",
    createdAt: offsetDay(today, -9 + number) + "T09:00:00.000Z",
    ...details,
  });
  const steps = (done: number, ...titles: string[]) =>
    titles.map((title, index) => ({
      id: String(index),
      title,
      done: index < done,
    }));

  return {
    version: 1,
    columns: [
      {
        id: "col-todo",
        title: "برای انجام",
        tasks: [
          task(8, "آماده‌سازی ارائهٔ نهایی", {
            description: "مرور اسلایدها و تمرین نمایش پروژه در کلاس",
            label: "ارائه",
            priority: 3,
            due: today,
            steps: steps(1, "انتخاب سناریوی ارائه", "ساخت اسلایدها", "ضبط نسخهٔ پشتیبان", "تمرین با زمان‌سنج"),
          }),
          task(7, "طراحی جلد پروپوزال", {
            cover: "lut",
            label: "طراحی",
            priority: 2,
            due: offsetDay(today, 1),
          }),
          task(6, "نوشتن آزمون‌های جابه‌جایی کارت", {
            label: "توسعه",
            due: offsetDay(today, 4),
            priority: 1,
            steps: steps(0, "تغییر ترتیب کارت‌ها", "انتقال به ستون خالی", "لغو جابه‌جایی"),
          }),
        ],
      },
      {
        id: "col-doing",
        title: "در حال انجام",
        tasks: [
          task(5, "طراحی هویت بصری تسک‌میت", {
            cover: "silk",
            label: "طراحی",
            priority: 3,
            due: offsetDay(today, 1),
            steps: steps(3, "طراحی نشان", "انتخاب رنگ‌ها", "انتخاب قلم فارسی", "طراحی آیکون‌ها", "مستندسازی"),
          }),
          task(4, "پیاده‌سازی ذخیرهٔ خودکار", {
            label: "توسعه",
            priority: 2,
            description: "بازیابی وضعیت تخته بعد از بستن مرورگر",
            due: offsetDay(today, 3),
            steps: steps(2, "ذخیرهٔ اطلاعات", "بازیابی اطلاعات", "مدیریت خطای ذخیره‌سازی"),
          }),
        ],
      },
      {
        id: "col-done",
        title: "انجام‌شده",
        tasks: [
          task(3, "ترسیم نمودار کلاس‌ها", {
            label: "تحلیل",
            priority: 2,
            description: "مدل‌سازی ارتباط بین تخته، ستون و کارت",
            steps: steps(3, "تعیین موجودیت‌ها", "تعیین روابط", "رسم نمودار"),
            due: offsetDay(today, -1),
          }),
          task(2, "راه‌اندازی مخزن پروژه", {
            label: "توسعه",
            priority: 1,
            due: offsetDay(today, -3),
          }),
          task(1, "نیازسنجی و تعریف محدودهٔ پروژه", {
            label: "پژوهش",
            description: "بررسی ابزارهای مشابه و انتخاب امکانات نسخهٔ اولیه",
            priority: 3,
            due: offsetDay(today, -5),
            steps: steps(4, "مصاحبه با دانشجویان", "مقایسهٔ ابزارها", "جمع‌بندی نیازها", "تعیین محدوده"),
          }),
        ],
      },
    ],
  };
}

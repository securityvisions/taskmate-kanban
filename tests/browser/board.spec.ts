import { audit, button, card, drag, expect, field, item, lane, test, visit } from "./fixtures";

test("the Pages subpath loads the local fonts, artwork and RTL board", async ({ page }) => {
  await visit(page);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator(".task-card")).toHaveCount(8);
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "38");
  expect(
    await page.evaluate(
      () => [...document.fonts].filter((face) => face.family === "Peyda" && face.status === "loaded").length,
    ),
  ).toBeGreaterThan(2);
  expect(
    await page
      .locator("img")
      .evaluateAll((images) => images.every((image) => (image as HTMLImageElement).naturalWidth > 0)),
  ).toBe(true);
  await audit(page);
});

test("new card, Persian date picker, custom label, steps, cover, edit, delete, undo and reload", async ({
  page,
}) => {
  await visit(page);
  await button(page, "کارت جدید").click();
  await expect(field(page, "عنوان کارت")).toBeFocused();
  await page.getByRole("dialog").getByRole("button", { name: "افزودن کارت" }).click();
  await expect(page.getByRole("alert")).toContainText("عنوان");
  await field(page, "عنوان کارت").fill("مرور گزارش");
  await field(page, "توضیح کارت").fill("جلسه با استاد");
  await button(page, "ستون برای انجام").click();
  await item(page, "در حال انجام").click();
  await button(page, "اولویت بدون اولویت").click();
  await item(page, "زیاد").click();
  await button(page, "موعد بدون موعد").click();
  await button(page, "ماه بعد").click();
  await button(page, "ماه قبل").click();
  await button(page, "فردا").click();
  await button(page, /برچسب، بدون/).click();
  await field(page, "برچسب دلخواه").fill("دانشگاه");
  await field(page, "برچسب دلخواه").press("Enter");
  await button(page, "افزودن تصویر").click();
  await button(page, "البرز").click();
  await field(page, "مرحلهٔ جدید").fill("گام اول");
  await field(page, "مرحلهٔ جدید").press("Enter");
  await page.getByRole("checkbox", { name: /گام اول/ }).click();
  await field(page, "مرحلهٔ جدید").fill("گام بعدی");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const created = lane(page, "doing").getByRole("article").first();
  await expect(created).toContainText("مرور گزارش");
  await expect(created).toContainText("دانشگاه");
  await expect(created).toContainText("فردا");
  await expect(created).toContainText("۱/۲");
  await page.reload();
  await expect(created.locator("img")).toHaveCount(1);
  await button(page, "ویرایش کارت مرور گزارش").click();
  await expect(field(page, "توضیح کارت")).toHaveValue("جلسه با استاد");
  await expect(page.getByRole("checkbox", { name: /گام اول/ })).toBeChecked();
  await field(page, "عنوان کارت").fill("گزارش نهایی");
  await button(page, "ذخیره").click();
  await button(page, "ویرایش کارت گزارش نهایی").click();
  await button(page, "حذف کارت").click();
  await button(page, "حذف کارت").click();
  await expect(page.getByText("گزارش نهایی")).toHaveCount(0);
  await button(page, "واگرد").click();
  await expect(created).toContainText("گزارش نهایی");
  await page.keyboard.press("Control+Shift+z");
  await expect(page.getByText("گزارش نهایی")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("گزارش نهایی")).toHaveCount(0);
});

test("inline composer, rename and reorder a column, delete populated column and recover", async ({
  page,
}) => {
  await visit(page);
  await button(page, "ستون جدید").click();
  await field(page, "نام ستون").fill("بازبینی");
  await field(page, "نام ستون").press("Enter");
  await button(page, "افزودن کارت به ستون «بازبینی»").click();
  await field(page, "عنوان کارت").fill("نمونه");
  await field(page, "توضیح کوتاه").fill("متن آزمایشی");
  await field(page, "توضیح کوتاه").press("Enter");
  await expect(button(page, "ویرایش کارت نمونه")).toBeVisible();
  await button(page, "گزینه‌های ستون بازبینی").click();
  await item(page, "تغییر نام ستون").click();
  await field(page, "نام ستون").fill("بازبینی نهایی");
  await button(page, "ذخیره").click();
  await button(page, "گزینه‌های ستون بازبینی نهایی").click();
  await item(page, "انتقال به راست").click();
  await expect(page.locator(".lane").nth(2)).toContainText("نمونه");
  await button(page, "گزینه‌های ستون بازبینی نهایی").click();
  await item(page, "حذف ستون").click();
  await expect(page.getByRole("dialog")).toContainText("۱ کارت");
  await button(page, "حذف ستون").click();
  await expect(page.locator(".lane")).toHaveCount(3);
  await page.keyboard.press("Control+z");
  await page.reload();
  await expect(page.locator(".lane")).toHaveCount(4);
  await expect(page.locator(".lane").nth(2)).toContainText("متن آزمایشی");
});

test("pointer sorting and cross-column moves persist with no accidental editor", async ({ page }) => {
  await visit(page);
  await drag(page, 8, 7, true);
  await expect(lane(page, "todo").getByRole("article").first()).toHaveAttribute("data-task", "task-7");
  await drag(page, 7, 5, false);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(lane(page, "doing").getByRole("article").first()).toHaveAttribute("data-task", "task-7");
  await expect(lane(page, "todo").getByRole("article")).toHaveCount(2);
});

test("RTL keyboard lift, cancel, reorder, cross-column drop and focus restoration", async ({ page }) => {
  await visit(page);
  const grip = card(page, 8).locator(".card-grip");
  await grip.focus();
  for (const key of ["Space", "ArrowLeft", "Escape"]) await page.keyboard.press(key);
  await expect(lane(page, "todo").getByRole("article").first()).toHaveAttribute("data-task", "task-8");
  for (const key of ["Space", "ArrowDown", "Space"]) await page.keyboard.press(key);
  await expect(lane(page, "todo").getByRole("article").nth(1)).toHaveAttribute("data-task", "task-8");
  await expect(grip).toBeFocused();
  for (const key of ["Space", "ArrowLeft", "ArrowLeft", "Enter"]) await page.keyboard.press(key);
  await expect(lane(page, "done").getByRole("article").nth(1)).toHaveAttribute("data-task", "task-8");
  await expect(grip).toBeFocused();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
});

test("complete, reopen, sort and combine filters without modifying the manual order", async ({ page }) => {
  await visit(page);
  await card(page, 8).locator(".complete-button").click();
  await expect(lane(page, "done").getByRole("article")).toHaveCount(4);
  await card(page, 8).locator(".complete-button").click();
  await expect(lane(page, "todo").getByRole("article").first()).toHaveAttribute("data-task", "task-8");
  await button(page, "مرتب‌سازی کارت‌ها").click();
  await item(page, "اولویت بیشتر").click();
  await expect(lane(page, "done").getByRole("article").first()).toHaveAttribute("data-task", "task-1");
  await button(page, "فیلتر کارت‌ها").click();
  await button(page, "طراحی").click();
  await button(page, "زیاد").click();
  await button(page, "نمایش نتیجه").click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(card(page, 5)).toBeVisible();
  await audit(page);
  await button(page, "حذف همهٔ فیلترها").click();
  await expect(page.getByRole("article")).toHaveCount(8);
  await page.reload();
  await expect(lane(page, "done").getByRole("article").first()).toHaveAttribute("data-task", "task-3");
});

test("command search opens a result, supports Arabic spelling and creates a card from the query", async ({
  page,
}) => {
  await visit(page);
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("هويت بصري");
  await page.keyboard.press("Enter");
  await expect(field(page, "عنوان کارت")).toHaveValue("طراحی هویت بصری تسک‌میت");
  await field(page, "عنوان کارت").fill("عنوان ذخیره‌نشده");
  await page.keyboard.press("Escape");
  await button(page, "خروج بدون ذخیره").click();
  await page.keyboard.press("/");
  await page.getByRole("combobox").fill("جلسهٔ راهنمایی");
  await page.keyboard.press("Enter");
  await expect(field(page, "عنوان کارت")).toHaveValue("جلسهٔ راهنمایی");
  await expect(field(page, "عنوان کارت")).toBeFocused();
  await page.keyboard.press("Control+Enter");
  await expect(button(page, "ویرایش کارت جلسهٔ راهنمایی")).toBeVisible();
});

test("board name, compact cards, panorama and list preferences survive a reload", async ({ page }) => {
  await visit(page);
  await button(page, "تغییر نام تخته").click();
  await field(page, "نام تخته").fill("درس مهندسی نرم‌افزار");
  await button(page, "ذخیره").click();
  await button(page, "تنظیمات تخته").click();
  await item(page, "کارت‌های فشرده").click();
  await button(page, "تنظیمات تخته").click();
  await item(page, "منظرهٔ تخته").click();
  await button(page, "فهرست").click();
  await page.reload();
  await expect(page.locator(".list-row")).toHaveCount(8);
  await expect(page.locator("h1")).toHaveText("درس مهندسی نرم‌افزار");
  await expect(page.locator(".night-sky")).toHaveCount(0);
  await button(page, "تخته").click();
  await expect(page.locator(".card-face.compact")).toHaveCount(8);
  await expect(page.locator(".artwork")).toHaveCount(0);
});

test("inline Persian shortcuts preview details, protect empty titles and survive reload", async ({
  page,
}) => {
  await visit(page);
  await lane(page, "todo").locator(".add-task").click();
  const title = field(page, "عنوان کارت");
  await button(page, "افزودن برچسب طراحی").click();
  await title.press("Enter");
  await expect(page.getByRole("alert")).toContainText("عنوان");
  await title.fill("مرور گزارش #پژوهش @فردا !فوری");
  await expect(button(page, "حذف برچسب پژوهش")).toBeVisible();
  await button(page, "حذف موعد فردا").click();
  await expect(title).not.toHaveValue(/@/);
  await button(page, "افزودن موعد فردا").click();
  await title.press("Enter");
  await expect(button(page, "ویرایش کارت مرور گزارش")).toBeVisible();
  await page.reload();
  const added = lane(page, "todo").getByRole("article").last();
  await expect(added).toContainText("پژوهش");
  await expect(added).toContainText("فردا");
  await expect(added).toContainText("اولویت زیاد");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("مرور فردا #آزمون @امروز !کم");
  await page.keyboard.press("Enter");
  await expect(field(page, "عنوان کارت")).toHaveValue("مرور فردا");
  await expect(button(page, "موعد امروز")).toBeVisible();
  await expect(button(page, "اولویت کم")).toBeVisible();
  await expect(button(page, "برچسب، آزمون")).toBeVisible();
});

test("single-character shortcuts are optional and modifier shortcuts remain active", async ({ page }) => {
  await visit(page);
  await page.keyboard.press("Shift+Slash");
  const toggle = page.getByRole("checkbox", { name: /تک‌کلیدی/ });
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await audit(page);
  await page.keyboard.press("Escape");
  await page.reload();
  for (const key of ["n", "v", "f", "/", "Shift+Slash"]) await page.keyboard.press(key);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".task-card")).toHaveCount(8);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
});

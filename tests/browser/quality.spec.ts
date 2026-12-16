import { audit, button, card, expect, field, lane, test, visit } from "./fixtures";

test("calendar, edit, search, focus and filter controls meet automated accessibility checks", async ({
  page,
}) => {
  await visit(page);
  await button(page, "ویرایش کارت طراحی هویت بصری تسک‌میت").click();
  await audit(page);
  await button(page, "موعد فردا").click();
  const selected = page.locator(".calendar-grid [aria-pressed=true]");
  await selected.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(selected).not.toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(selected).toBeFocused();
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await button(page, "انصراف").click();
  await expect(button(page, "ویرایش کارت طراحی هویت بصری تسک‌میت")).toBeFocused();
  await button(page, /جست‌وجو در تخته/).click();
  await audit(page);
  await page.keyboard.press("Escape");
  await button(page, "تمرکز").click();
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(button(page, "تمرکز")).toBeFocused();
  await button(page, "فیلتر کارت‌ها").click();
  await audit(page);
});

test("a running timer follows elapsed time, survives reload, pauses, and completes its selected card", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-16T12:00:00Z") });
  await visit(page);
  await button(page, "تمرکز").click();
  await button(page, "۱۵ دقیقه").click();
  await button(page, /کارت تمرکز/).click();
  await page.getByRole("menuitem", { name: "آماده‌سازی ارائهٔ نهایی" }).click();
  await button(page, "شروع تمرکز").click();
  await button(page, "بستن").click();
  await page.clock.fastForward(62_000);
  await page.reload();
  await button(page, /زمان تمرکز/).click();
  await expect(page.getByRole("timer")).toContainText("۱۳:");
  await button(page, "مکث").click();
  const atPause = await page.getByRole("timer").innerText();
  await page.clock.fastForward(60_000);
  await expect(page.getByRole("timer")).toHaveText(atPause);
  await button(page, "ادامه").click();
  await page.clock.fastForward(15 * 60_000);
  await expect(page.getByRole("timer")).toHaveText("۰۰:۰۰");
  await button(page, "کار را انجام دادم").click();
  await expect(lane(page, "done").getByRole("article").first()).toHaveAttribute("data-task", "task-8");
  await expect(button(page, "تمرکز")).toBeVisible();
});

test("storage denial leaves the board usable and makes the risk of data loss visible", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await visit(page);
  await expect(page.getByRole("alert")).toContainText("ذخیره در این مرورگر ممکن نیست");
  await card(page, 8).locator(".complete-button").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
});

test("corrupt board data is never silently overwritten", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("taskmate.board.v1") === null)
      localStorage.setItem("taskmate.board.v1", "{bad data");
  });
  await visit(page);
  await expect(page.getByRole("alert")).toBeVisible();
  await card(page, 8).locator(".complete-button").click();
  expect(await page.evaluate(() => localStorage.getItem("taskmate.board.v1"))).toBe("{bad data");
});

test("a board saved in the previous release keeps its content after editing and reloading", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("taskmate.board.v1") === null)
      localStorage.setItem(
        "taskmate.board.v1",
        JSON.stringify({
          version: 1,
          columns: [
            {
              id: "col-a",
              title: "ستون شخصی",
              tasks: [
                {
                  id: "existing",
                  title: "قالب قدیمی",
                  number: 27,
                  createdAt: "2024-01-01",
                  description: "نمونهٔ قبلی",
                },
              ],
            },
            { id: "col-done", title: "تمام", tasks: [] },
          ],
        }),
      );
  });
  await visit(page);
  await expect(page.getByRole("article")).toHaveCount(1);
  await button(page, "ویرایش کارت قالب قدیمی").click();
  await expect(field(page, "توضیح کارت")).toHaveValue("نمونهٔ قبلی");
  await field(page, "عنوان کارت").fill("عنوان تازه");
  await button(page, "ذخیره").click();
  await page.reload();
  await expect(button(page, "ویرایش کارت عنوان تازه")).toBeVisible();
  await expect(page.locator(".lane-head").first()).toContainText("ستون شخصی");
  await expect(page.getByRole("article")).toContainText("نمونهٔ قبلی");
});

test("mobile through 4K stays inside the viewport, including long unbroken titles and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page);
  await button(page, "ویرایش کارت آماده‌سازی ارائهٔ نهایی").click();
  await field(page, "عنوان کارت").fill("الف".repeat(40));
  await field(page, "توضیح کارت").fill("شرح".repeat(150));
  await button(page, "ذخیره").click();
  await expect(page.locator(".modal")).toHaveCount(0);
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1440, 900],
    [1920, 1080],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height });
    const measured = await page.evaluate(() => ({
      width: document.body.scrollWidth,
      rootWidth: document.documentElement.scrollWidth,
      columns: [...document.querySelectorAll(".lane-items")].every(
        (node) => node.scrollWidth <= node.clientWidth + 1,
      ),
      height: document.querySelector(".lane-items")!.clientHeight,
      animated: document.getAnimations().length,
    }));
    expect(measured.width).toBe(width);
    expect(measured.rootWidth).toBe(width);
    expect(measured.columns).toBe(true);
    expect(measured.height).toBeGreaterThan(90);
    expect(measured.animated).toBe(0);
  }
});

test("presentation and laptop sizes show all eight sample cards and column add buttons", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page);
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".task-card")).toHaveCount(8);
    for (const add of await page.locator(".add-task").all())
      await expect(add).toBeInViewport({ ratio: 0.99 });
  }
});

test("keyboard completion and closing a quick entry retain a usable tab position", async ({ page }) => {
  await visit(page);
  const action = card(page, 8).locator(".complete-button");
  await action.focus();
  await page.keyboard.press("Enter");
  await expect(lane(page, "done").getByRole("article").first()).toHaveAttribute("data-task", "task-8");
  await expect(action).toBeFocused();
  const add = lane(page, "todo").locator(".add-task");
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(field(page, "عنوان کارت")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(add).toBeFocused();
});

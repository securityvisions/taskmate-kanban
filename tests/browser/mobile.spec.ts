import { audit, button, card, expect, field, lane, test, visit } from "./fixtures";

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: process.env.PW_BROWSER !== "firefox",
  hasTouch: true,
  deviceScaleFactor: 2,
});

test("a touch drag onto a column tab moves the card and brings the destination into view", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Raw touch gestures use a Chromium CDP session.");
  await visit(page);
  await expect(lane(page, "todo")).toBeInViewport({ ratio: 0.95 });
  await audit(page);
  const handle = (await card(page, 8).locator(".card-grip").boundingBox())!;
  const tab = (await page.locator(".lane-tabs button").last().boundingBox())!;
  const client = await context.newCDPSession(page);
  const point = (p: number) => ({
    x: (handle.x + handle.width / 2) * (1 - p) + (tab.x + tab.width / 2) * p,
    y: (handle.y + handle.height / 2) * (1 - p) + (tab.y + tab.height / 2) * p,
  });
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(0)] });
  await expect(page.locator(".moving")).toBeVisible();
  for (let i = 1; i <= 12; i++) {
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point(i / 12)] });
  }
  await expect(page.locator(".tab-target")).toBeVisible();
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(lane(page, "done")).toBeInViewport({ ratio: 0.95 });
  await expect(lane(page, "done").getByRole("article").first()).toHaveAttribute("data-task", "task-8");
  await page.reload();
  await expect(lane(page, "done").getByRole("article")).toHaveCount(4);
});

test("a new mobile card follows the selected column, including a date, and can be edited from the list", async ({
  page,
}) => {
  await visit(page);
  await page.locator(".lane-tabs button").nth(1).tap();
  await expect(lane(page, "doing")).toBeInViewport({ ratio: 0.99 });
  await button(page, "کارت جدید").tap();
  await expect(button(page, "ستون در حال انجام")).toBeVisible();
  await field(page, "عنوان کارت").fill("آزمون موبایل");
  await button(page, "موعد بدون موعد").tap();
  await button(page, "فردا").tap();
  await page.getByRole("dialog").getByRole("button", { name: "افزودن کارت" }).tap();
  await expect(lane(page, "doing").getByRole("article").first()).toContainText("آزمون موبایل");
  await button(page, "فهرست").tap();
  await button(page, "ویرایش کارت آزمون موبایل").tap();
  await expect(button(page, "موعد فردا")).toBeVisible();
  await field(page, "عنوان کارت").fill("نسخهٔ موبایل");
  await button(page, "ذخیره").tap();
  await page.reload();
  await expect(button(page, "ویرایش کارت نسخهٔ موبایل")).toBeVisible();
  await audit(page);
});

test("mobile column options and Persian calendar remain usable at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await visit(page);
  await button(page, "گزینه‌های ستون برای انجام").tap();
  await page.getByRole("menuitem", { name: "تغییر نام ستون" }).tap();
  await field(page, "نام ستون").fill("برای فردا");
  await button(page, "ذخیره").tap();
  await expect(page.locator(".lane-tabs")).toContainText("برای فردا");
  await button(page, "کارت جدید").tap();
  await button(page, "موعد بدون موعد").tap();
  await expect(page.locator(".calendar")).toBeInViewport({ ratio: 0.98 });
  await audit(page);
  await button(page, "امروز").tap();
  await expect(button(page, "موعد امروز")).toBeVisible();
});

test("a tap on the grip can reorder or move a card without a drag", async ({ page }) => {
  await visit(page);
  const handle = card(page, 8).locator(".card-grip");
  await handle.tap();
  const picker = page.locator(".move-picker");
  await expect(picker).toBeVisible();
  await audit(page);
  await picker.getByRole("button", { name: "پایین‌تر" }).tap();
  await expect(lane(page, "todo").getByRole("article").nth(1)).toHaveAttribute("data-task", "task-8");
  await handle.tap();
  await picker.getByRole("button", { name: "در حال انجام" }).tap();
  await expect(lane(page, "doing")).toBeInViewport({ ratio: 0.95 });
  await expect(lane(page, "doing").getByRole("article").first()).toHaveAttribute("data-task", "task-8");
  await page.reload();
  await expect(lane(page, "doing").getByRole("article")).toHaveCount(3);
});

test("mobile form controls stay above a reduced visual viewport", async ({ page }) => {
  await visit(page);
  await button(page, "کارت جدید").tap();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperties(viewport, {
      height: { value: 460, configurable: true },
      offsetTop: { value: 20, configurable: true },
      scale: { value: 1, configurable: true },
    });
    viewport.dispatchEvent(new Event("resize"));
  });
  const editor = page.locator(".task-editor");
  await expect(page.locator("html")).toHaveAttribute("data-keyboard", "");
  await expect
    .poll(() => editor.evaluate((node) => node.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(480);
  await field(page, "عنوان کارت").fill("تمرین روی موبایل");
  await editor.getByRole("button", { name: "افزودن کارت" }).tap();
  await expect(button(page, "ویرایش کارت تمرین روی موبایل")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, "height", { value: window.innerHeight });
    window.visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(page.locator("html")).not.toHaveAttribute("data-keyboard", "");
});

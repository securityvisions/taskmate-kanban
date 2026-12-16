import { expect, test as base, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export const test = base.extend<{ watchPage: void }>({
  watchPage: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) errors.push(message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400) errors.push(response.status() + " " + response.url());
        const url = new URL(response.url());
        if (
          url.protocol.startsWith("http") &&
          (url.hostname !== "127.0.0.1" || !url.pathname.startsWith("/taskmate-kanban/"))
        ) {
          errors.push("Unexpected asset " + response.url());
        }
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
export const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
export const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
export const lane = (page: Page, id: string) => page.locator(`[data-column="col-${id}"]`);
export const card = (page: Page, number: number) => page.locator(`[data-task="task-${number}"]`);

export async function audit(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const transitions = document
      .getAnimations()
      .filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
    await Promise.allSettled(transitions.map((animation) => animation.finished));
  });
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, ...v.nodes.map((n) => n.failureSummary + " " + n.html)]),
  ).toEqual([]);
}

export async function visit(page: Page) {
  await page.goto("./");
  await expect(page.locator("h1")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

export async function drag(page: Page, task: number, target: number, below: boolean) {
  const handle = card(page, task).locator(".card-open");
  // Wait until the previous reorder has settled before taking a pointer coordinate.
  await handle.hover();
  const from = (await handle.boundingBox())!;
  const to = (await card(page, target).boundingBox())!;
  const x = from.x + 0.5 * from.width,
    y = from.y + 10;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 18, { steps: 4 });
  await page.mouse.move(to.x + to.width * 0.5, to.y + to.height * (below ? 0.75 : 0.2), { steps: 18 });
  await expect(page.locator(".moving")).toBeVisible();
  await page.mouse.up();
  await expect(page.locator(".moving")).toHaveCount(0);
}

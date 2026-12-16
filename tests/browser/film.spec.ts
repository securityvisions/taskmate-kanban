import { test, button, expect, visit } from "./fixtures";

for (const width of [1440, 375]) {
  test(`film loads on demand and returns focus at ${width}px`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height: 820 });
    const requests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/film/")) requests.push(r.url());
    });
    await visit(page);
    expect(requests).toEqual([]);
    const trigger = button(page, "تماشای فیلم");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const video = page.getByRole("dialog").locator("video");
    await expect(video).toBeVisible();
    await expect.poll(() => requests.some((url) => url.endsWith(".webp"))).toBe(true);
    expect(requests.some((url) => url.endsWith(".mp4"))).toBe(false);
    if (
      browserName === "chromium" &&
      (await video.evaluate((v: HTMLVideoElement) =>
        v.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"'),
      ))
    ) {
      await video.evaluate((v: HTMLVideoElement) => v.play());
      await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
    }
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(page.locator("video")).toHaveCount(0);
  });
}

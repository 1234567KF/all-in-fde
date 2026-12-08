import { expect, test } from "@playwright/test";

import { login } from "./support";

/**
 * 视觉基线：由**有头**项目产生，作为 E6-10 的浏览器层 artifact。
 *
 * 为什么单独一条用例：
 * - 冒烟用例只在失败时留截图，成功时没有产物；E6 要的是「这条链路走通过」的证据图。
 * - 基线图只做证据，不做像素比对：工作台内容随数据变化，逐像素比对会天天报红，
 *   最后被人用 --update-snapshots 糊过去，等于没测。
 *
 * 只在 chromium-headed 跑；无头项目跳过（避免门禁里多一份无意义产物）。
 */
test.describe("视觉基线", () => {
  test.skip(({ headless }) => headless, "视觉基线只由有头模式产生");

  test("登录后工作台整页截图", async ({ page }, testInfo) => {
    await login(page);
    await expect(page).toHaveURL(/\/dashboard/);
    // 不用 networkidle：通知用 SSE 长连接，永远等不到 idle。
    // 改为等页面主体渲染完 + 一小段稳定期，避免截到骨架屏。
    await expect(page.locator("main, [data-slot='sidebar'], nav, aside").first()).toBeVisible();
    await page.waitForLoadState("load");
    await page.waitForTimeout(1200);

    const file = testInfo.outputPath("dashboard-baseline.png");
    await page.screenshot({ path: file, fullPage: true });
    // 把截图挂进报告，人点开就能看，不必翻目录
    await testInfo.attach("dashboard-baseline", { path: file, contentType: "image/png" });
    expect(file).toBeTruthy();
  });

  test("登录页截图", async ({ page }, testInfo) => {
    await page.goto("/login");
    await expect(page.locator("#email")).toBeVisible();
    const file = testInfo.outputPath("login-baseline.png");
    await page.screenshot({ path: file, fullPage: true });
    await testInfo.attach("login-baseline", { path: file, contentType: "image/png" });
    expect(file).toBeTruthy();
  });
});

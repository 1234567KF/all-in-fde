import { expect, test } from "@playwright/test";

import { collectConsoleErrors, expectNoConsoleErrors, LOGIN, login } from "./support";

/**
 * 冒烟主链：登录 → 工作台 → 侧边栏可达。
 *
 * 这张用例是生成项目的 E2E 起点，也是 E6-10「浏览器层证据」的最小实现：
 * 从登录页第一个输入框开始，逐步走，控制台错误为 0。
 * 业务模块加自己的 e2e/*.spec.ts，不要改这张——它守的是「门还开着」。
 */
test.describe("冒烟主链", () => {
  test("登录页可打开，账号与密码输入框都在", async ({ page }) => {
    test.info().annotations.push(
      { type: "role", description: "访客" },
      { type: "page", description: "A-LOGIN" },
      { type: "state", description: "完整" },
    );
    const errors = collectConsoleErrors(page);
    await page.goto(LOGIN.path);
    await expect(page.locator(LOGIN.accountInput)).toBeVisible();
    await expect(page.locator(LOGIN.passwordInput)).toBeVisible();
    await expect(page.getByRole("button", { name: LOGIN.submitName })).toBeEnabled();
    expectNoConsoleErrors(errors);
  });

  test("错误密码给出提示，且停留在登录页", async ({ page }) => {
    test.info().annotations.push(
      { type: "role", description: "访客" },
      { type: "page", description: "A-LOGIN" },
      { type: "state", description: "异常" },
    );
    await page.goto(LOGIN.path);
    await page.locator(LOGIN.accountInput).fill("admin");
    await page.locator(LOGIN.passwordInput).fill("definitely-wrong-password");
    await page.getByRole("button", { name: LOGIN.submitName }).click();
    // 不绑死文案：只要 URL 没走、有可见的提示即可
    await expect(page).toHaveURL(new RegExp(LOGIN.path));
    await expect(page.locator("[role='alert'], .text-destructive").first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("正确账号登录后落到工作台，控制台无错误", async ({ page }) => {
    test.info().annotations.push(
      { type: "role", description: "管理员" },
      { type: "page", description: "A-DASHBOARD" },
      { type: "state", description: "完整" },
    );
    const errors = collectConsoleErrors(page);
    await login(page);
    await expect(page).toHaveURL(/\/dashboard/);
    // 侧边栏存在即可说明应用外壳起来了（具体菜单项由角色决定，不在此断言）
    await expect(page.locator("nav, [data-slot='sidebar'], aside").first()).toBeVisible({
      timeout: 10_000,
    });
    expectNoConsoleErrors(errors);
  });

  test("登录后刷新仍保持登录态", async ({ page }) => {
    test.info().annotations.push(
      { type: "role", description: "管理员" },
      { type: "page", description: "A-DASHBOARD" },
      { type: "state", description: "完整" },
    );
    await login(page);
    await page.reload();
    await expect(page).not.toHaveURL(new RegExp(LOGIN.path), { timeout: 15_000 });
  });
});

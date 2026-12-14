import { expect, test } from "@playwright/test";

import { collectConsoleErrors, expectNoConsoleErrors, LOGIN } from "./support";

/**
 * 状态分支场景示范（总分结构，参考人工测试脚本「贵高速订单逆向测试脚本」）。
 *
 * 同一操作「登录」在不同前置状态下分支不同：
 *   S-01 账号启用·密码正确 → 成功落工作台
 *   S-02 账号启用·密码错误 → 拒绝并提示
 * 这正是「前置状态驱动分支」——覆盖表总表按操作类型列矩阵、分表按组→子步骤展开期望vs实际。
 *
 * 约定：
 *  - 用例注解 scenario 指向 e2e/scenarios.json 的场景 id（覆盖表据此 join 期望与实际）。
 *  - precondition/op/branch/cap 注解供总表矩阵与注册明细使用。
 *  - test.step 标题以子步骤 seq 开头（A1.1/A2.1…），覆盖表据此匹配步骤级实际结果。
 *
 * 业务模块照此结构写自己的状态分支场景；冒烟用例（smoke.spec.ts）守「门还开着」，不改。
 */

test("S-01 正常登录落工作台", async ({ page }) => {
  test.info().annotations.push(
    { type: "scenario", description: "S-01" },
    { type: "precondition", description: "账号启用·密码正确" },
    { type: "op", description: "登录" },
    { type: "branch", description: "成功落工作台" },
    { type: "cap", description: "CAP-AUTH-01" },
    { type: "role", description: "管理员" },
    { type: "page", description: "A-DASHBOARD" },
    { type: "state", description: "完整" },
  );
  const errors = collectConsoleErrors(page);

  await test.step("A1.1 打开登录页", async () => {
    await page.goto(LOGIN.path);
    await expect(page.locator(LOGIN.accountInput)).toBeVisible();
    await expect(page.locator(LOGIN.passwordInput)).toBeVisible();
  });
  await test.step("A1.2 输入正确账号密码", async () => {
    await page.locator(LOGIN.accountInput).fill("admin");
    await page.locator(LOGIN.passwordInput).fill("admin123");
  });
  await test.step("A2.1 提交登录", async () => {
    await page.getByRole("button", { name: LOGIN.submitName }).click();
    await expect(page).toHaveURL(/\/(dashboard|$)/, { timeout: 15_000 });
  });
  await test.step("A2.2 校验凭证签发token", async () => {
    // 登录成功落到工作台即证明凭证校验通过、token 已签发
    await expect(page).toHaveURL(/\/dashboard/);
  });
  await test.step("A3.1 落工作台侧边栏可见", async () => {
    await expect(page.locator("nav, [data-slot='sidebar'], aside").first()).toBeVisible({ timeout: 10_000 });
  });

  expectNoConsoleErrors(errors);
});

test("S-02 密码错误拒绝并提示", async ({ page }) => {
  test.info().annotations.push(
    { type: "scenario", description: "S-02" },
    { type: "precondition", description: "账号启用·密码错误" },
    { type: "op", description: "登录" },
    { type: "branch", description: "拒绝并提示" },
    { type: "cap", description: "CAP-AUTH-02" },
    { type: "role", description: "访客" },
    { type: "page", description: "A-LOGIN" },
    { type: "state", description: "异常" },
  );

  await test.step("A1.1 打开登录页", async () => {
    await page.goto(LOGIN.path);
    await expect(page.locator(LOGIN.accountInput)).toBeVisible();
  });
  await test.step("A1.2 输入错误密码", async () => {
    await page.locator(LOGIN.accountInput).fill("admin");
    await page.locator(LOGIN.passwordInput).fill("definitely-wrong-password");
  });
  await test.step("A2.1 提交登录", async () => {
    await page.getByRole("button", { name: LOGIN.submitName }).click();
    await expect(page).toHaveURL(new RegExp(LOGIN.path));
  });
  await test.step("A2.2 校验凭证失败", async () => {
    await expect(page.locator("[role='alert'], .text-destructive").first()).toBeVisible({ timeout: 10_000 });
  });
});

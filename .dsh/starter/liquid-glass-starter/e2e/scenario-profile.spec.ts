import { expect, test } from "@playwright/test";

import { login } from "./support";

/**
 * 个人资料编辑的状态分支场景（总分结构示范，真实功能 PUT /users/me 仅允许改 name）。
 *
 * 同一操作「个人资料编辑」在不同前置状态下分支不同：
 *   S-03 名称合法且有变更 → 保存成功并持久化
 *   S-04 名称为空        → 保存按钮禁用（缺项拦截，可操作性断言）
 *
 * 字段名按本项目实际定义（登录/个人资料编辑），不套电商。复杂流程（审批/驳回/逆向）
 * 照此结构写；简单项目无状态分支可不建注册表，覆盖表自动平铺。
 */

const SAVE_BTN = /保存|Save/;
// 个人设置页有多个「保存」按钮（个人资料/登录密码），限定到个人资料表单行：
// #displayName 的祖父容器（flex 行）内只含个人资料这一个保存按钮。
const profileSave = (page: import("@playwright/test").Page) =>
  page.locator("#displayName").locator("../..").getByRole("button", { name: SAVE_BTN });

test("S-03 编辑显示名称保存并持久化", async ({ page }) => {
  test.info().annotations.push(
    { type: "scenario", description: "S-03" },
    { type: "precondition", description: "已登录·有编辑权限·名称有变更" },
    { type: "op", description: "个人资料编辑" },
    { type: "branch", description: "保存成功并持久化" },
    { type: "cap", description: "CAP-USER-01" },
    { type: "role", description: "管理员" },
    { type: "page", description: "A-SETTINGS" },
    { type: "state", description: "完整" },
  );
  const newName = `E2E名称_${Date.now()}`;

  await login(page);
  await test.step("A1.1 进入个人设置页", async () => {
    await page.goto("/settings");
    await expect(page.locator("#displayName")).toBeVisible({ timeout: 10_000 });
  });
  await test.step("A1.2 修改显示名称", async () => {
    await page.locator("#displayName").fill(newName);
    await expect(profileSave(page)).toBeEnabled();
  });
  await test.step("A2.1 点击保存", async () => {
    await profileSave(page).click();
    // 保存成功后按钮回到禁用（名称已等于服务端值，无变更）
    await expect(profileSave(page)).toBeDisabled({ timeout: 10_000 });
  });
  await test.step("A2.2 校验持久化", async () => {
    await page.reload();
    await expect(page.locator("#displayName")).toHaveValue(newName, { timeout: 10_000 });
  });
});

test("S-04 清空显示名称保存按钮禁用", async ({ page }) => {
  test.info().annotations.push(
    { type: "scenario", description: "S-04" },
    { type: "precondition", description: "已登录·名称为空" },
    { type: "op", description: "个人资料编辑" },
    { type: "branch", description: "保存按钮禁用（缺项）" },
    { type: "cap", description: "CAP-USER-02" },
    { type: "role", description: "管理员" },
    { type: "page", description: "A-SETTINGS" },
    { type: "state", description: "异常" },
  );

  await login(page);
  await test.step("A1.1 进入个人设置页", async () => {
    await page.goto("/settings");
    await expect(page.locator("#displayName")).toBeVisible({ timeout: 10_000 });
  });
  await test.step("A1.2 清空显示名称", async () => {
    await page.locator("#displayName").fill("");
  });
  await test.step("A2.1 校验保存按钮禁用", async () => {
    // 名称必填：空名时保存按钮禁用（缺项拦截，不是点了没反应）
    await expect(profileSave(page)).toBeDisabled();
  });
});

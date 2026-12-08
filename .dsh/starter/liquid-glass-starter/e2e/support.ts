import { expect, type ConsoleMessage, type Page } from "@playwright/test";

/**
 * E2E 共用件：登录与「控制台无 A 类错」断言。
 *
 * 为什么单独抽出来：E6-8 要求控制台错误数为 0，且必须在真实浏览器里监听，
 * 不能拿「静态资源 200」代理。所有用例都该用同一套监听与登录步骤，
 * 否则每张票各写一遍，迟早漂移成两套口径。
 */

/** 种子账号：空库首次建库时由 API 写入（见 apps/api/src/db.ts），密码默认 admin123 */
export const CREDENTIALS = {
  user: process.env.E2E_USER ?? "admin",
  pass: process.env.E2E_PASSWORD ?? "admin123",
};

/** 登录页的稳定定位器（优先 role/label，避免绑死 class 与文案变体） */
export const LOGIN = {
  path: "/login",
  accountInput: "#email",
  passwordInput: "#password",
  submitName: /进入系统|登录|Sign in/,
};

/**
 * 控制台错误收集：装一次，用例结束时断言为空。
 * 忽略浏览器扩展与 favicon 噪音，其余一律算失败——A 类错就是 A 类错。
 */
export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  const noise = /favicon|net::ERR_INTERNET_DISCONNECTED|Download the React DevTools/i;

  page.on("console", (msg: ConsoleMessage) => {
    if (msg.type() === "error" && !noise.test(msg.text())) errors.push(msg.text());
  });
  page.on("pageerror", (err: Error) => {
    if (!noise.test(err.message)) errors.push(err.message);
  });
  return errors;
}

/** 从登录页第一个输入框开始登录，落到工作台 */
export async function login(page: Page): Promise<void> {
  await page.goto(LOGIN.path);
  await expect(page.locator(LOGIN.accountInput)).toBeVisible();
  await page.locator(LOGIN.accountInput).fill(CREDENTIALS.user);
  await page.locator(LOGIN.passwordInput).fill(CREDENTIALS.pass);
  await page.getByRole("button", { name: LOGIN.submitName }).click();
  // 登录成功的判据是落到工作台，而不是「按钮点过了」
  await expect(page).toHaveURL(/\/(dashboard|$)/, { timeout: 15_000 });
}

/** 断言控制台没有 A 类错误，并把错误原文带进失败信息 */
export function expectNoConsoleErrors(errors: string[]): void {
  expect(errors, `控制台出现 ${errors.length} 条错误：\n${errors.join("\n")}`).toEqual([]);
}

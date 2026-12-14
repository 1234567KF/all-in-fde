/**
 * E2E 隔离库重置（复盘④ R32 / 用户要求「每次都可复跑」）。
 *
 * 在 webServer 启动 API 之前删掉 E2E 专用库（.e2e-artifacts/db），
 * 让 API 冷启动时重新播种——保证整条套件每次都从同一份干净数据起步，
 * 业务用例造的数据不会累积到下一次运行。
 *
 * 只删 E2E 隔离库，绝不碰开发库（apps/api/data）或演示库。
 * 由 playwright.config.ts 的 webServer.command 前置调用：
 *   node e2e/reset-db.mjs && bun run dev
 *
 * 幂等：库不存在时直接成功。打印目标库路径（verify.md 要求验证脚本打印目标库）。
 */
import { existsSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

if (process.env.NODE_ENV === "production") {
  console.error("[e2e-reset] 禁止在生产环境重置");
  process.exit(1);
}

const dataDir = resolve(process.cwd(), ".e2e-artifacts", "db");
console.log(`[e2e-reset] 目标隔离库：${dataDir}`);

if (existsSync(dataDir)) {
  rmSync(dataDir, { recursive: true, force: true });
  console.log("[e2e-reset] 已删除旧库，API 冷启动将重新播种（每次运行同一份干净数据）");
} else {
  console.log("[e2e-reset] 无旧库，首次运行");
}

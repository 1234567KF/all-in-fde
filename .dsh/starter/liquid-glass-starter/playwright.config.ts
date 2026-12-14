import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { defineConfig, devices } from "@playwright/test";

/**
 * 浏览器通道选择：优先用已下载的 Chromium，没有就退回系统浏览器。
 *
 * 为什么需要：Playwright 默认要求 `playwright install chromium`（约 130 MB）。
 * 企业内网或国内网络经常下不动，结果 E6 的浏览器层验收直接做不了。
 * 系统装了 Edge / Chrome 时可以直接借，零下载。
 *
 * 优先级：E2E_CHANNEL 显式指定 > 已下载 Chromium > 系统 Edge > 系统 Chrome。
 * 显式指定示例：`E2E_CHANNEL=chrome bun run test:e2e`
 */
function detectChannel(): "msedge" | "chrome" | undefined {
  const explicit = process.env.E2E_CHANNEL?.trim();
  if (explicit === "msedge" || explicit === "chrome") return explicit;

  const cacheByPlatform: Record<string, string> = {
    win32: join(homedir(), "AppData", "Local", "ms-playwright"),
    darwin: join(homedir(), "Library", "Caches", "ms-playwright"),
    linux: join(homedir(), ".cache", "ms-playwright"),
  };
  const cache = cacheByPlatform[process.platform];
  if (cache && existsSync(cache)) {
    const hasChromium = readdirSync(cache).some(
      (name) => name.startsWith("chromium") && !name.includes("headless_shell")
    );
    if (hasChromium) return undefined; // 用下载的 Chromium
  }

  if (process.platform === "win32") {
    const candidates: Array<["msedge" | "chrome", string]> = [
      ["msedge", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"],
      ["msedge", "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"],
      ["chrome", join(process.env.PROGRAMFILES ?? "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe")],
    ];
    for (const [channel, exe] of candidates) {
      if (existsSync(exe)) return channel;
    }
  }
  return undefined; // 交给 Playwright 报「请先 e2e:install」
}

const channel = detectChannel();
const channelNote = channel
  ? `系统 ${channel === "msedge" ? "Edge" : "Chrome"}（未下载 Chromium）`
  : "Playwright Chromium";

/**
 * E2E 配置：真实浏览器从登录页起步。
 *
 * 为什么存在：all-in-fde 的 E6 要求「至少一条链路由真实浏览器从登录页第一个输入框开始」，
 * 单元测试与接口测试证明不了「人能不能用」。本配置是该要求的执行体。
 *
 * 用法：
 *   bun run test:e2e       # 无头跑门禁（自动选浏览器通道）
 *   bun run test:e2e:headed# 有头跑，录截图与 trace 作证据
 *   bun run e2e:install    # 可选：下载 Chromium，脱离系统浏览器
 *
 * 证据落盘：失败时写 .e2e-artifacts/（trace、screenshot、video），已进 .gitignore；
 * 需要交人工卡时把截图复制到 .fde-tmp/ 再引用。
 */
export default defineConfig({
  testDir: "./e2e",
  // 串跑是验收判据（复盘④ R32 / E6-11）：同一进程内连跑全绿才算数，单场景过不算。
  // workers=1 + fullyParallel=false 保证串行、不重启浏览器；不要改成并行。
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },

  // JSON reporter 始终输出：e2e/coverage.mjs 读它生成人工可读的覆盖表格。
  // HTML reporter 仅 CI（本地用覆盖表格即可，不必每次起报告服务）。
  reporter: process.env.CI
    ? [["list"], ["json", { outputFile: ".e2e-artifacts/results.json" }], ["html", { outputFolder: ".e2e-artifacts/report", open: "never" }]]
    : [["list"], ["json", { outputFile: ".e2e-artifacts/results.json" }]],

  outputDir: ".e2e-artifacts",

  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // 录屏需要 ffmpeg（`playwright install ffmpeg`）；默认关，用 E2E_VIDEO=on 打开
    video: process.env.E2E_VIDEO === "on" ? "retain-on-failure" : "off",
    viewport: { width: 1440, height: 900 },
    // 中文界面统一用中文 locale，日期/数字格式才与真实用户一致
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    // 有头环境基线（复盘④ R33）：窗口被遮挡后 Chromium 会降频/暂停渲染器，
    // 输入不再处理，表现为「点击无反应」且只在串跑暴露。这三个参数关掉后台节流，
    // 让有头验收的失败可归因到产品而不是环境。记进 env.json 的 e2eRunner.baseline。
    launchOptions: {
      args: [
        "--disable-backgrounding-occluded-windows",
        "--disable-renderer-backgrounding",
        "--disable-background-timer-throttling",
      ],
    },
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], ...(channel ? { channel } : {}) },
    },
    {
      // 有头：产生视觉基线截图，作为 E6 的浏览器层 artifact
      name: "chromium-headed",
      use: {
        ...devices["Desktop Chrome"],
        ...(channel ? { channel } : {}),
        headless: false,
        // 有头模式可选录屏（需 ffmpeg；缺省会让 newPage 直接失败，所以跟随 E2E_VIDEO）
        video: process.env.E2E_VIDEO === "on" ? "on" : "off",
      },
    },
  ],

  /**
   * 自动起服务：API(3000) + Web(5173)。
   * 已在跑就复用（本地开发时不必反复冷启动）；CI 下强制自己起，保证干净进程。
   *
   * E2E 用**独立的库**（.e2e-artifacts/db），不碰开发库：
   * 1. 测试要能反复跑，不能受开发库里的脏数据影响；
   * 2. 密码显式固定，不依赖开发机的 SEED_ADMIN_PASSWORD；
   * 3. 这也让「删库重建」这条冷启动要求可自动执行。
   */
  webServer: {
    // 先重置 E2E 隔离库再起 API：保证整条套件每次从同一份干净种子起步，
    // 业务用例造的数据不累积到下次运行（复盘④ R32「每次都可复跑」）。
    command: "node e2e/reset-db.mjs && bun run dev",
    url: "http://localhost:5173",
    // 默认不复用：复用的服务没有上面的 DATA_DIR / 密码，会连到开发库导致用例随机失败。
    // 想复用（本地已开着 dev）就设 E2E_REUSE_SERVER=1，并自行保证库干净。
    reuseExistingServer: process.env.E2E_REUSE_SERVER === "1",
    timeout: 180_000,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      DATA_DIR: join(process.cwd(), ".e2e-artifacts", "db"),
      SEED_ADMIN_PASSWORD: process.env.E2E_PASSWORD ?? "admin123",
    },
  },
});

/** 供 CI 或诊断打印：当前会用什么浏览器跑 E2E */
export const resolvedChannel = channel;
export const channelDescription = channelNote;

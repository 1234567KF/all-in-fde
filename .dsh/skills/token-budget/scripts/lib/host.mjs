/** 宿主判定：DSH 与 QoderCN。无第三方依赖。 */
import { homedir } from 'node:os';
import { join } from 'node:path';

export function hostName(env = process.env) {
  const forced = String(env.FDE_HOST || '').trim().toLowerCase();
  if (forced === 'dsh') return 'dsh';
  if (forced === 'qoder-cn' || forced === 'qodercn') return 'qoder-cn';
  if (env.QODER_HOME || env.QODER_CONFIG_DIR || env.QODER_PRODUCT_ID === 'qoder-cn') return 'qoder-cn';
  return 'dsh';
}

/** QoderCN 配置根：QODER_HOME / QODER_CONFIG_DIR，默认 ~/.qoder-cn。 */
export function qoderHome(env = process.env) {
  return env.QODER_HOME || env.QODER_CONFIG_DIR || join(homedir(), '.qoder-cn');
}

/** 当前宿主的本机数据根：QoderCN 为 ~/.qoder-cn，DSH 为 ~/.dsh。 */
export function hostHome(env = process.env) {
  return hostName(env) === 'qoder-cn' ? qoderHome(env) : join(homedir(), '.dsh');
}

/** 本机数据根候选：当前宿主优先，另一宿主兜底。 */
export function hostHomes(env = process.env) {
  const qoder = qoderHome(env);
  const dsh = join(homedir(), '.dsh');
  return hostName(env) === 'qoder-cn' ? [qoder, dsh] : [dsh, qoder];
}

/** 全局技能目录候选：当前宿主优先，另一宿主兜底。 */
export function globalSkillsDirs(env = process.env) {
  return hostHomes(env).map((root) => join(root, 'skills'));
}

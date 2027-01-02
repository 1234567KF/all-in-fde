#!/usr/bin/env node
/**
 * Standalone MiniMax H3 image client bundled with the hypit-minimax skill.
 *
 * It has no npm dependencies and no DSH imports. Node.js 18.3+ (global fetch, parseArgs)
 * and a MiniMax API key with balance or plan quota are the only requirements.
 */

import { existsSync, realpathSync } from 'node:fs'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

export const VERSION = '0.2.0'
export const DEFAULT_BASE_URL = 'https://api.minimaxi.com'
export const DEFAULT_MODEL = 'MiniMax-H3-Image'
export const IMAGE_PATH = '/v1/images/generations'
export const AREAS = Object.freeze(['1K', '2K', '4K'])
export const MAX_IMAGES = 10
export const MIN_SIZE_PIXELS = 655360
export const MAX_SIZE_PIXELS = 20000000
export const MIN_RATIO = 1 / 3
export const MAX_RATIO = 3
export const KEY_ENV_NAMES = Object.freeze(['MINIMAX_API_KEY', 'MINIMAX_CN_API_KEY'])

const EXIT_CODES = Object.freeze({
  ERROR: 1,
  INVALID_ARGUMENT: 2,
  NO_API_KEY: 3,
  INSUFFICIENT_BALANCE: 4,
  API_ERROR: 5,
  NETWORK_ERROR: 6,
  FILE_CONFLICT: 7,
  FILE_ERROR: 8,
  INVALID_RESPONSE: 9,
})

export class MiniMaxImageError extends Error {
  constructor(message, code = 'ERROR') {
    super(message)
    this.name = 'MiniMaxImageError'
    this.code = code
    this.exitCode = EXIT_CODES[code] ?? EXIT_CODES.ERROR
  }
}

function fail(message, code) {
  throw new MiniMaxImageError(message, code)
}

function isBalanceFailure(message) {
  return /insufficient[ _-]?balance|余额不足|quota\s+(?:exhausted|exceeded|not\s+enough)|exceeded\s+(?:the\s+)?quota/i.test(message)
}

/** Remove a secret before putting an error message on stderr. */
export function redact(text, secret) {
  const value = String(text ?? '')
  if (typeof secret !== 'string' || secret.length === 0) return value
  return value.split(secret).join('[REDACTED]')
}

function isValidAspectRatio(value) {
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(value)
  if (match === null) return false
  const width = Number(match[1])
  const height = Number(match[2])
  if (width < 1 || height < 1 || width > 300 || height > 300) return false
  const ratio = width / height
  return ratio >= MIN_RATIO && ratio <= MAX_RATIO
}

function isValidSize(value) {
  const match = /^(\d{1,5})x(\d{1,5})$/.exec(value)
  if (match === null) return false
  const width = Number(match[1])
  const height = Number(match[2])
  const pixels = width * height
  if (pixels < MIN_SIZE_PIXELS || pixels > MAX_SIZE_PIXELS) return false
  const ratio = width / height
  return ratio >= MIN_RATIO && ratio <= MAX_RATIO
}

/**
 * Validate options and build the JSON body for POST /v1/images/generations.
 * Kept as a pure function so it can be tested and previewed with --dry-run.
 */
export function buildPayload(options = {}) {
  const prompt = typeof options.prompt === 'string' ? options.prompt.trim() : ''
  if (prompt === '') fail('prompt must be a non-empty string', 'INVALID_ARGUMENT')

  const model = typeof options.model === 'string' && options.model.trim() !== '' ? options.model.trim() : DEFAULT_MODEL
  const area = typeof options.area === 'string' && options.area !== '' ? options.area.toUpperCase() : '2K'
  if (!AREAS.includes(area)) fail(`unsupported area "${area}"; supported tiers are ${AREAS.join(', ')}`, 'INVALID_ARGUMENT')

  const size = typeof options.size === 'string' && options.size !== '' ? options.size.trim() : undefined
  if (size !== undefined && !isValidSize(size)) {
    fail(`unsupported size "${size}"; use WIDTHxHEIGHT with ${MIN_SIZE_PIXELS} to ${MAX_SIZE_PIXELS} pixels and a ratio between 1:3 and 3:1`, 'INVALID_ARGUMENT')
  }

  const aspectRatio = typeof options.aspectRatio === 'string' && options.aspectRatio !== '' ? options.aspectRatio : 'auto'
  if (aspectRatio !== 'auto' && !isValidAspectRatio(aspectRatio)) {
    fail(`unsupported aspect_ratio "${aspectRatio}"; use "auto" or X:Y between 1:3 and 3:1, such as 16:9`, 'INVALID_ARGUMENT')
  }

  const count = options.n === undefined ? 1 : options.n
  if (!Number.isInteger(count) || count < 1 || count > MAX_IMAGES) {
    fail(`n must be an integer between 1 and ${MAX_IMAGES}`, 'INVALID_ARGUMENT')
  }

  const payload = { model, prompt, n: count, response_format: 'b64_json' }
  if (size !== undefined) {
    payload.size = size
  } else {
    if (aspectRatio !== 'auto') payload.aspect_ratio = aspectRatio
    payload.area = area
  }
  if (options.disablePromptEnhancement === true) {
    if (size === undefined && aspectRatio === 'auto') {
      fail('prompt enhancement is disabled, so an explicit aspect_ratio or size is required', 'INVALID_ARGUMENT')
    }
    payload.disable_prompt_enhanced = true
  }
  return payload
}

/** Read MINIMAX_API_KEY, then MINIMAX_CN_API_KEY from an env-like object. */
export function resolveApiKey(env) {
  for (const name of KEY_ENV_NAMES) {
    const value = env?.[name]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  fail(`no MiniMax API key: set ${KEY_ENV_NAMES.join(' or ')} in the environment, or pass --env-file pointing to a file that defines one`, 'NO_API_KEY')
}

/** Parse a simple KEY=VALUE env file without expanding variables or printing values. */
export async function loadEnvFile(filePath) {
  let text
  try {
    text = await readFile(filePath, 'utf8')
  } catch (error) {
    fail(`could not read env file "${filePath}": ${error?.message ?? String(error)}`, 'INVALID_ARGUMENT')
  }
  const values = {}
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(trimmed)
    if (match === null) fail(`env file ${filePath}:${index + 1}: expected NAME=VALUE`, 'INVALID_ARGUMENT')
    let value = match[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    } else {
      value = value.replace(/\s+#.*$/, '').trim()
    }
    values[match[1]] = value
  }
  return values
}

/** Identify the real image format from leading bytes. */
export function sniffMediaType(data) {
  if (!(data instanceof Uint8Array)) return undefined
  if (data.length >= 8 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) return 'image/png'
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg'
  if (data.length >= 12) {
    const riff = String.fromCharCode(...data.slice(0, 4))
    const webp = String.fromCharCode(...data.slice(8, 12))
    if (riff === 'RIFF' && webp === 'WEBP') return 'image/webp'
  }
  if (data.length >= 6) {
    const gif = String.fromCharCode(...data.slice(0, 6))
    if (gif === 'GIF87a' || gif === 'GIF89a') return 'image/gif'
  }
  return undefined
}

export function extensionFor(mediaType) {
  if (mediaType === 'image/jpeg') return 'jpg'
  if (mediaType === 'image/png') return 'png'
  if (mediaType === 'image/webp') return 'webp'
  if (mediaType === 'image/gif') return 'gif'
  return 'bin'
}

/** Read dimensions from the actual bytes; returns {} when the format is not understood. */
export function imageDimensions(data, mediaType) {
  try {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
    if (mediaType === 'image/png' && data.length >= 24) {
      return { width: view.getUint32(16, false), height: view.getUint32(20, false) }
    }
    if (mediaType === 'image/gif' && data.length >= 10) {
      return { width: view.getUint16(6, true), height: view.getUint16(8, true) }
    }
    if (mediaType === 'image/jpeg') {
      let offset = 2
      while (offset + 3 < data.length) {
        if (data[offset] !== 0xff) {
          offset += 1
          continue
        }
        while (offset < data.length && data[offset] === 0xff) offset += 1
        const marker = data[offset]
        offset += 1
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue
        if (marker === 0xd9 || marker === 0xda) break
        if (offset + 1 >= data.length) break
        const segmentLength = view.getUint16(offset, false)
        if (segmentLength < 2 || offset + segmentLength > data.length) break
        const isFrameHeader =
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)
        if (isFrameHeader && segmentLength >= 7) {
          return { width: view.getUint16(offset + 5, false), height: view.getUint16(offset + 3, false) }
        }
        offset += segmentLength
      }
    }
    if (mediaType === 'image/webp' && data.length >= 30) {
      const chunk = String.fromCharCode(...data.slice(12, 16))
      if (chunk === 'VP8X') {
        const width = 1 + (data[24] | (data[25] << 8) | (data[26] << 16))
        const height = 1 + (data[27] | (data[28] << 8) | (data[29] << 16))
        return { width, height }
      }
      if (chunk === 'VP8 ' && data[23] === 0x9d && data[24] === 0x01 && data[25] === 0x2a) {
        return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff }
      }
      if (chunk === 'VP8L' && data[20] === 0x2f) {
        const bits = view.getUint32(21, true)
        return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
      }
    }
  } catch {
    // Unknown or truncated metadata is not fatal; the payload itself is still a real image.
  }
  return {}
}

export function parseReportedSize(size) {
  if (typeof size !== 'string') return {}
  const match = /^(\d+)x(\d+)$/.exec(size)
  return match === null ? {} : { width: Number(match[1]), height: Number(match[2]) }
}

function normalizeEndpoint(baseUrl) {
  let url
  try {
    url = new URL(baseUrl)
  } catch {
    fail(`invalid base URL "${baseUrl}"`, 'INVALID_ARGUMENT')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') fail('base URL must use http or https', 'INVALID_ARGUMENT')
  return `${baseUrl.replace(/\/+$/, '')}${IMAGE_PATH}`
}

function fetchWithTimeout(fetchImpl, url, init, timeoutMs, timeoutMessage) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  if (typeof timer.unref === 'function') timer.unref()
  return fetchImpl(url, { ...init, signal: controller.signal })
    .catch(error => {
      if (controller.signal.aborted) fail(timeoutMessage, 'NETWORK_ERROR')
      fail(`request failed: ${error?.message ?? String(error)}`, 'NETWORK_ERROR')
    })
    .finally(() => clearTimeout(timer))
}

/** POST the payload and return { requestId, entries }. The API key never appears in errors. */
export async function requestImages(options) {
  const { baseUrl = DEFAULT_BASE_URL, apiKey, payload, timeoutMs = 180000, fetchImpl = globalThis.fetch } = options
  if (typeof fetchImpl !== 'function') fail('this Node.js runtime has no global fetch; use Node.js 18 or newer', 'NETWORK_ERROR')
  const endpoint = normalizeEndpoint(baseUrl)
  let response
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(payload),
      },
      timeoutMs,
      `the MiniMax image request timed out after ${timeoutMs} ms`,
    )
  } catch (error) {
    if (error instanceof MiniMaxImageError) throw new MiniMaxImageError(redact(error.message, apiKey), error.code)
    fail(redact(`the MiniMax image request failed: ${error?.message ?? String(error)}`, apiKey), 'NETWORK_ERROR')
  }

  let text
  try {
    text = await response.text()
  } catch (error) {
    fail(redact(`could not read the MiniMax response: ${error?.message ?? String(error)}`, apiKey), 'NETWORK_ERROR')
  }
  const safeText = redact(text, apiKey)
  let body
  try {
    body = JSON.parse(text)
  } catch {
    fail(`the MiniMax image endpoint returned HTTP ${response.status}: ${safeText.slice(0, 300)}`, 'API_ERROR')
  }

  const base = body?.base_resp
  const statusCode = base?.status_code === undefined || base?.status_code === null ? undefined : Number(base.status_code)
  const statusMessage = typeof base?.status_msg === 'string' ? base.status_msg.trim() : ''
  let failure
  if (typeof body?.error?.message === 'string' && body.error.message.trim() !== '') {
    failure = body.error.message.trim()
  } else if (statusCode !== undefined && Number.isFinite(statusCode) && statusCode !== 0) {
    failure = statusMessage || `base_resp.status_code ${statusCode}`
  } else if (statusCode === undefined && statusMessage !== '' && !/^(success|ok|succeeded)$/i.test(statusMessage)) {
    failure = statusMessage
  } else if (!response.ok) {
    failure = `HTTP ${response.status}: ${safeText.slice(0, 300)}`
  }
  if (failure !== undefined) {
    const message = redact(`MiniMax image generation failed: ${failure}`, apiKey)
    fail(message, isBalanceFailure(failure) ? 'INSUFFICIENT_BALANCE' : 'API_ERROR')
  }

  const data = Array.isArray(body?.data) ? body.data : []
  if (data.length === 0) fail('MiniMax image generation returned no image data', 'INVALID_RESPONSE')
  const entries = data.map(item => {
    if (typeof item?.b64_json === 'string' && item.b64_json !== '') {
      return { kind: 'base64', value: item.b64_json, size: item.size, revisedPrompt: item.revised_prompt }
    }
    if (typeof item?.url === 'string' && item.url !== '') {
      return { kind: 'url', value: item.url, size: item.size, revisedPrompt: item.revised_prompt }
    }
    return undefined
  })
  if (entries.some(entry => entry === undefined)) {
    fail('MiniMax image generation returned an entry without image data', 'INVALID_RESPONSE')
  }
  return { requestId: body?.request_id, entries }
}

/** Download an image URL returned instead of base64. No Authorization header is sent here. */
export async function downloadImage(url, { timeoutMs = 180000, fetchImpl = globalThis.fetch } = {}) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    fail('MiniMax returned an invalid image URL', 'INVALID_RESPONSE')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') fail('MiniMax returned a non-HTTP image URL', 'INVALID_RESPONSE')
  try {
    const response = await fetchWithTimeout(fetchImpl, url, {}, timeoutMs, `image download timed out after ${timeoutMs} ms`)
    if (!response.ok) fail(`could not download the generated image (HTTP ${response.status})`, 'NETWORK_ERROR')
    return new Uint8Array(await response.arrayBuffer())
  } catch (error) {
    if (error instanceof MiniMaxImageError) throw error
    fail(`could not download the generated image: ${error?.message ?? String(error)}`, 'NETWORK_ERROR')
  }
}

function slugModel(model) {
  return model.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'model'
}

function validName(name) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/.test(name)) return false
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i.test(name)) return false
  return true
}

function timestamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
}

async function readPrompt(value, env, cwd) {
  const fromArg = typeof value.prompt === 'string' ? value.prompt : ''
  const fromFile = typeof value['prompt-file'] === 'string' ? value['prompt-file'] : ''
  if (fromArg !== '' && fromFile !== '') fail('pass either --prompt or --prompt-file, not both', 'INVALID_ARGUMENT')
  if (fromFile !== '') {
    try {
      const raw = fromFile === '-' ? await readFile(0, 'utf8') : await readFile(resolve(cwd, fromFile), 'utf8')
      return raw.replace(/^\uFEFF/, '').trim()
    } catch (error) {
      fail(`could not read prompt file: ${error?.message ?? String(error)}`, 'INVALID_ARGUMENT')
    }
  }
  if (fromArg !== '') return fromArg
  fail('a prompt is required: pass --prompt or --prompt-file (or --help)', 'INVALID_ARGUMENT')
}

function positiveInteger(value, flag) {
  const text = String(value)
  if (!/^\d+$/.test(text) || Number(text) < 1) fail(`${flag} must be a positive integer`, 'INVALID_ARGUMENT')
  return Number(text)
}

const HELP = `MiniMax H3 独立生图客户端（hypit-minimax v${VERSION}）

用法:
  node scripts/minimax-image.mjs --prompt "画面描述" --out-dir assets/generated --name scene-01
  node scripts/minimax-image.mjs --prompt-file prompt.txt --aspect-ratio 16:9 --area 2K --n 1
  node scripts/minimax-image.mjs --prompt "..." --env-file .env --dry-run

必填（二选一）:
  --prompt TEXT              直接给出提示词
  --prompt-file PATH         从 UTF-8 文件读取；PATH 为 - 时读标准输入

可选:
  --out-dir DIR              输出目录，默认 assets/generated（相对当前目录）
  --name STEM                ASCII 文件名前缀，输出 STEM-1.png 等；默认 minimax-<model>-<UTC时间>
  --model ID                 默认 MiniMax-H3-Image（也接受 MiniMax-H3-Image-Highspeed）
  --aspect-ratio RATIO       auto 或 1:3 到 3:1 之间的 X:Y，默认 auto
  --area TIER                1K / 2K / 4K，默认 2K；使用 --size 时忽略
  --size WIDTHxHEIGHT        显式像素尺寸，655360 到 20000000 像素
  --n COUNT                  1 到 10，默认 1
  --base-url URL             默认 https://api.minimaxi.com，也可用 MINIMAX_IMAGE_BASE_URL
  --timeout-ms MS            单次请求/下载超时，默认 180000
  --env-file PATH            可选的 KEY=VALUE 文件，例如 .env；已有环境变量优先
  --no-prompt-enhancement    关闭服务端提示词改写；此时必须给出 aspect-ratio 或 size
  --dry-run                  只校验并打印请求体，不读取密钥、不发请求
  --help                     显示本帮助
  --version                  显示版本

密钥:
  只用环境变量 MINIMAX_API_KEY，其次 MINIMAX_CN_API_KEY；或 --env-file 中的同名变量。
  不接受命令行密钥参数，不读取 DSH profile，不打印密钥。缺少密钥退出码 3。

退出码:
  0 成功（或 dry-run/help/version）  2 参数错误  3 无密钥  4 余额/额度不足
  5 API 错误  6 网络/超时  7 文件已存在  8 写入失败  9 响应异常  1 其他错误
`

function parseCli(argv) {
  try {
    const { values } = parseArgs({
      args: argv,
      allowPositionals: false,
      strict: true,
      options: {
        prompt: { type: 'string' },
        'prompt-file': { type: 'string' },
        'out-dir': { type: 'string' },
        name: { type: 'string' },
        model: { type: 'string' },
        'aspect-ratio': { type: 'string' },
        area: { type: 'string' },
        size: { type: 'string' },
        n: { type: 'string' },
        'base-url': { type: 'string' },
        'timeout-ms': { type: 'string' },
        'env-file': { type: 'string' },
        'no-prompt-enhancement': { type: 'boolean', default: false },
        'dry-run': { type: 'boolean', default: false },
        help: { type: 'boolean', default: false },
        version: { type: 'boolean', default: false },
      },
    })
    return values
  } catch (error) {
    fail(`invalid arguments: ${error?.message ?? String(error)}`, 'INVALID_ARGUMENT')
  }
}

/** Run the CLI. Returns the process exit code; exported for tests. */
export async function main(argv, options = {}) {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? (text => process.stdout.write(text))
  const stderr = options.stderr ?? (text => process.stderr.write(text))
  let secret
  try {
    const args = parseCli(argv)
    if (args.help) {
      stdout(HELP)
      return 0
    }
    if (args.version) {
      stdout(`hypit-minimax standalone image client ${VERSION}\n`)
      return 0
    }

    let env = { ...(options.env ?? process.env) }
    if (typeof args['env-file'] === 'string') {
      const loaded = await loadEnvFile(resolve(cwd, args['env-file']))
      for (const [name, value] of Object.entries(loaded)) {
        if (typeof env[name] !== 'string' || env[name].trim() === '') env[name] = value
      }
    }

    let name = typeof args.name === 'string' ? args.name.trim() : undefined
    if (name !== undefined && !validName(name)) {
      fail('name must be ASCII letters, digits, dot, underscore or hyphen, at most 81 characters, with no path separators', 'INVALID_ARGUMENT')
    }
    const timeoutMs = args['timeout-ms'] === undefined ? 180000 : positiveInteger(args['timeout-ms'], '--timeout-ms')
    let count = 1
    if (args.n !== undefined) {
      if (!/^\d+$/.test(args.n)) fail('n must be an integer between 1 and 10', 'INVALID_ARGUMENT')
      count = Number(args.n)
    }
    const prompt = await readPrompt(args, env, cwd)
    const model = typeof args.model === 'string' && args.model.trim() !== '' ? args.model.trim() : (env.MINIMAX_IMAGE_MODEL?.trim() || DEFAULT_MODEL)
    const payload = buildPayload({
      prompt,
      model,
      aspectRatio: typeof args['aspect-ratio'] === 'string' ? args['aspect-ratio'] : undefined,
      area: typeof args.area === 'string' ? args.area : undefined,
      size: typeof args.size === 'string' ? args.size : undefined,
      n: count,
      disablePromptEnhancement: args['no-prompt-enhancement'] === true,
    })
    const baseUrl = typeof args['base-url'] === 'string' && args['base-url'].trim() !== ''
      ? args['base-url'].trim()
      : (env.MINIMAX_IMAGE_BASE_URL?.trim() || DEFAULT_BASE_URL)
    const endpoint = normalizeEndpoint(baseUrl)
    const outDir = resolve(cwd, typeof args['out-dir'] === 'string' && args['out-dir'].trim() !== '' ? args['out-dir'] : 'assets/generated')

    if (args['dry-run'] === true) {
      stdout(JSON.stringify({ dry_run: true, endpoint, out_dir: outDir, payload }, null, 2) + '\n')
      return 0
    }

    const base = name ?? `minimax-${slugModel(model)}-${timestamp()}`
    let existing = []
    try {
      existing = await readdir(outDir)
    } catch (error) {
      if (error?.code !== 'ENOENT') fail(`could not inspect output directory: ${error?.message ?? String(error)}`, 'FILE_ERROR')
    }
    for (let index = 1; index <= count; index += 1) {
      const collision = existing.find(entry => entry.startsWith(`${base}-${index}.`))
      if (collision !== undefined) fail(`refusing to overwrite existing file: ${join(outDir, collision)}; choose another --name`, 'FILE_CONFLICT')
    }

    secret = resolveApiKey(env)
    const response = await requestImages({ baseUrl, apiKey: secret, payload, timeoutMs })
    try {
      await mkdir(outDir, { recursive: true })
    } catch (error) {
      fail(`could not create output directory: ${error?.message ?? String(error)}`, 'FILE_ERROR')
    }

    const files = []
    for (const [index, entry] of response.entries.entries()) {
      let data
      if (entry.kind === 'base64') {
        data = new Uint8Array(Buffer.from(entry.value, 'base64'))
      } else {
        data = await downloadImage(entry.value, { timeoutMs })
      }
      const mediaType = sniffMediaType(data)
      if (mediaType === undefined) fail('MiniMax returned bytes that are not a supported image format (PNG, JPEG, WebP or GIF)', 'INVALID_RESPONSE')
      const file = join(outDir, `${base}-${index + 1}.${extensionFor(mediaType)}`)
      if (existsSync(file)) fail(`refusing to overwrite existing file: ${file}; choose another --name`, 'FILE_CONFLICT')
      try {
        await writeFile(file, data, { flag: 'wx' })
      } catch (error) {
        if (error?.code === 'EEXIST') fail(`refusing to overwrite existing file: ${file}; choose another --name`, 'FILE_CONFLICT')
        fail(`could not write ${file}: ${error?.message ?? String(error)}`, 'FILE_ERROR')
      }
      const measured = imageDimensions(data, mediaType)
      const reported = parseReportedSize(entry.size)
      files.push({
        file,
        media_type: mediaType,
        bytes: data.byteLength,
        ...(measured.width === undefined ? reported : measured),
        ...(entry.revisedPrompt === undefined ? {} : { revised_prompt: entry.revisedPrompt }),
      })
    }

    const result = {
      transport: 'bundled-minimax-image',
      model,
      prompt,
      aspect_ratio: payload.size === undefined ? (payload.aspect_ratio ?? 'auto') : 'size',
      area: payload.size === undefined ? payload.area : 'custom',
      ...(response.requestId === undefined ? {} : { request_id: response.requestId }),
      files,
    }
    stdout(JSON.stringify(result, null, 2) + '\n')
    return 0
  } catch (error) {
    const known = error instanceof MiniMaxImageError ? error : new MiniMaxImageError(error?.message ?? String(error))
    stderr(`minimax-image: [${known.code}] ${redact(known.message, secret)}\n`)
    return known.exitCode
  }
}

function isDirectRun() {
  if (process.argv[1] === undefined) return false
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isDirectRun()) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = code
  })
}

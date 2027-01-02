import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import test from 'node:test'
import {
  MiniMaxImageError,
  buildPayload,
  extensionFor,
  imageDimensions,
  loadEnvFile,
  redact,
  resolveApiKey,
  sniffMediaType,
} from './minimax-image.mjs'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'minimax-image.mjs')
// A real 1x1 transparent PNG.
const TINY_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
const SECRET = 'unit-test-secret-do-not-print'

function cleanEnv(extra = {}) {
  const env = { ...process.env }
  for (const name of ['MINIMAX_API_KEY', 'MINIMAX_CN_API_KEY', 'MINIMAX_IMAGE_MODEL', 'MINIMAX_IMAGE_BASE_URL']) delete env[name]
  return { ...env, ...extra }
}

function runCli(args, { cwd, env = cleanEnv() }) {
  return runNode([SCRIPT, ...args], { cwd, env })
}

function runNode(args, { cwd, env = cleanEnv() }) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd, env, windowsHide: true })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => { stdout += chunk })
    child.stderr.on('data', chunk => { stderr += chunk })
    child.on('error', reject)
    child.on('close', code => resolve({ code, stdout, stderr }))
  })
}

async function withMockServer(handler, body) {
  const requests = []
  const server = createServer((req, res) => {
    let raw = ''
    req.setEncoding('utf8')
    req.on('data', chunk => { raw += chunk })
    req.on('end', () => {
      const record = { method: req.method, url: req.url, headers: req.headers, body: raw ? JSON.parse(raw) : undefined }
      requests.push(record)
      handler(record, res)
    })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  try {
    return await body({ baseUrl: `http://127.0.0.1:${port}`, requests })
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
}

test('buildPayload mirrors the H3 request fields and defaults', () => {
  assert.deepEqual(buildPayload({ prompt: '  a tiny harbor  ' }), {
    model: 'MiniMax-H3-Image',
    prompt: 'a tiny harbor',
    n: 1,
    response_format: 'b64_json',
    area: '2K',
  })
  assert.deepEqual(buildPayload({ prompt: 'a harbor', aspectRatio: '16:9', area: '1K', n: 1 }), {
    model: 'MiniMax-H3-Image',
    prompt: 'a harbor',
    n: 1,
    response_format: 'b64_json',
    aspect_ratio: '16:9',
    area: '1K',
  })
  const sized = buildPayload({ prompt: 'a harbor', size: '1280x720', aspectRatio: '16:9', area: '4K' })
  assert.equal(sized.size, '1280x720')
  assert.equal('aspect_ratio' in sized, false)
  assert.equal('area' in sized, false)
  assert.equal(buildPayload({ prompt: 'x', disablePromptEnhancement: true, aspectRatio: '1:1' }).disable_prompt_enhanced, true)
})

test('buildPayload rejects unsupported values with INVALID_ARGUMENT', () => {
  const cases = [
    { prompt: '   ' },
    { prompt: 'x', area: '8K' },
    { prompt: 'x', aspectRatio: '4:1' },
    { prompt: 'x', aspectRatio: '16:0' },
    { prompt: 'x', size: '100x100' },
    { prompt: 'x', n: 0 },
    { prompt: 'x', n: 11 },
    { prompt: 'x', n: 1.5 },
    { prompt: 'x', disablePromptEnhancement: true },
  ]
  for (const input of cases) {
    assert.throws(() => buildPayload(input), error => error instanceof MiniMaxImageError && error.code === 'INVALID_ARGUMENT' && error.exitCode === 2)
  }
})

test('API key resolution prefers MINIMAX_API_KEY and never changes the value', () => {
  assert.equal(resolveApiKey({ MINIMAX_API_KEY: '  first  ', MINIMAX_CN_API_KEY: 'second' }), 'first')
  assert.equal(resolveApiKey({ MINIMAX_API_KEY: ' ', MINIMAX_CN_API_KEY: 'second' }), 'second')
  assert.throws(() => resolveApiKey({}), error => error.code === 'NO_API_KEY' && error.exitCode === 3)
})

test('env file parsing handles comments, export and quotes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hypit-minimax-env-'))
  try {
    const file = join(dir, '.env')
    await writeFile(file, '# comment\nMINIMAX_API_KEY="quoted-value"\nexport MINIMAX_CN_API_KEY=plain # trailing\nexport EMPTY=\n', 'utf8')
    assert.deepEqual(await loadEnvFile(file), { MINIMAX_API_KEY: 'quoted-value', MINIMAX_CN_API_KEY: 'plain', EMPTY: '' })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('format sniffing, dimensions and redaction use real bytes', () => {
  assert.equal(sniffMediaType(TINY_PNG), 'image/png')
  assert.deepEqual(imageDimensions(TINY_PNG, 'image/png'), { width: 1, height: 1 })
  const jpegHeader = Uint8Array.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x20, 0x00, 0x40, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  assert.equal(sniffMediaType(jpegHeader), 'image/jpeg')
  assert.deepEqual(imageDimensions(jpegHeader, 'image/jpeg'), { width: 64, height: 32 })
  const gifHeader = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x30, 0x00, 0x20, 0x00])
  assert.equal(sniffMediaType(gifHeader), 'image/gif')
  assert.deepEqual(imageDimensions(gifHeader, 'image/gif'), { width: 48, height: 32 })
  const webp = new Uint8Array(30)
  webp.set(Buffer.from('RIFF0000WEBP'), 0)
  webp.set(Buffer.from('VP8X'), 12)
  webp[24] = 0x3f; webp[25] = 0x00; webp[26] = 0x00
  webp[27] = 0x1f; webp[28] = 0x00; webp[29] = 0x00
  assert.equal(sniffMediaType(webp), 'image/webp')
  assert.deepEqual(imageDimensions(webp, 'image/webp'), { width: 64, height: 32 })
  assert.equal(extensionFor('image/jpeg'), 'jpg')
  assert.equal(redact(`bad ${SECRET} key ${SECRET}`, SECRET), 'bad [REDACTED] key [REDACTED]')
})

test('dry-run validates the payload without reading a key or calling the network', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hypit-minimax-dry-'))
  try {
    const result = await runCli(['--prompt', 'sunshower harbor', '--aspect-ratio', '16:9', '--n', '1', '--dry-run'], { cwd: dir })
    assert.equal(result.code, 0, result.stderr)
    assert.equal(result.stderr, '')
    const preview = JSON.parse(result.stdout)
    assert.equal(preview.dry_run, true)
    assert.equal(preview.payload.model, 'MiniMax-H3-Image')
    assert.equal(preview.payload.aspect_ratio, '16:9')
    assert.equal(preview.payload.area, '2K')
    assert.equal(preview.payload.response_format, 'b64_json')
    assert.equal(result.stdout.includes(SECRET), false)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('bundled CLI generates, writes and reports an image using only an env file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hypit-minimax-run-'))
  try {
    await writeFile(join(dir, 'prompt.txt'), 'a quiet harbor after rain\n', 'utf8')
    await writeFile(join(dir, '.env'), `MINIMAX_API_KEY="${SECRET}"\n`, 'utf8')
    await withMockServer((record, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ request_id: 'req-unit-1', data: [{ b64_json: TINY_PNG.toString('base64'), size: '1x1', revised_prompt: 'a quiet harbor' }] }))
    }, async ({ baseUrl, requests }) => {
      const args = ['--prompt-file', 'prompt.txt', '--env-file', '.env', '--name', 'harbor-smoke', '--aspect-ratio', '16:9', '--area', '2K', '--n', '1', '--base-url', baseUrl]
      const result = await runCli(args, { cwd: dir })
      assert.equal(result.code, 0, result.stderr)
      assert.equal(result.stderr, '')
      assert.equal(result.stdout.includes(SECRET), false)
      assert.equal(requests.length, 1)
      assert.equal(requests[0].method, 'POST')
      assert.equal(requests[0].url, '/v1/images/generations')
      assert.equal(requests[0].headers.authorization, `Bearer ${SECRET}`)
      assert.deepEqual(requests[0].body, {
        model: 'MiniMax-H3-Image',
        prompt: 'a quiet harbor after rain',
        n: 1,
        response_format: 'b64_json',
        aspect_ratio: '16:9',
        area: '2K',
      })
      const output = JSON.parse(result.stdout)
      assert.equal(output.transport, 'bundled-minimax-image')
      assert.equal(output.request_id, 'req-unit-1')
      assert.equal(output.files.length, 1)
      assert.equal(output.files[0].media_type, 'image/png')
      assert.equal(output.files[0].width, 1)
      assert.equal(output.files[0].height, 1)
      assert.equal(output.files[0].bytes, TINY_PNG.length)
      assert.equal(output.files[0].revised_prompt, 'a quiet harbor')
      assert.equal(output.files[0].file, join(dir, 'assets', 'generated', 'harbor-smoke-1.png'))
      assert.deepEqual(await readFile(output.files[0].file), TINY_PNG)

      // The same name must be refused before any paid API request is sent.
      const again = await runCli(args, { cwd: dir })
      assert.equal(again.code, 7)
      assert.match(again.stderr, /FILE_CONFLICT/)
      assert.equal(requests.length, 1)
      assert.deepEqual(await readFile(output.files[0].file), TINY_PNG)
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('insufficient balance exits 4, redacts the key and writes no file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hypit-minimax-balance-'))
  try {
    await withMockServer((record, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ base_resp: { status_code: 1008, status_msg: 'insufficient balance' } }))
    }, async ({ baseUrl, requests }) => {
      const result = await runCli(['--prompt', 'a harbor', '--name', 'balance-case', '--base-url', baseUrl], { cwd: dir, env: cleanEnv({ MINIMAX_API_KEY: SECRET }) })
      assert.equal(result.code, 4)
      assert.match(result.stderr, /INSUFFICIENT_BALANCE/)
      assert.match(result.stderr, /insufficient balance/)
      assert.equal(result.stderr.includes(SECRET), false)
      assert.equal(result.stdout, '')
      assert.equal(requests.length, 1)
      await assert.rejects(readFile(join(dir, 'assets', 'generated', 'balance-case-1.png')), error => error.code === 'ENOENT')
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('missing key exits 3 without making a request', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hypit-minimax-nokey-'))
  try {
    const result = await runCli(['--prompt', 'a harbor', '--out-dir', 'out'], { cwd: dir })
    assert.equal(result.code, 3)
    assert.match(result.stderr, /NO_API_KEY/)
    assert.equal(result.stdout, '')
    await assert.rejects(readFile(join(dir, 'out')), error => error.code === 'ENOENT')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('help and version work without a key', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hypit-minimax-help-'))
  try {
    const help = await runCli(['--help'], { cwd: dir })
    assert.equal(help.code, 0)
    assert.match(help.stdout, /--prompt-file/)
    assert.match(help.stdout, /MINIMAX_API_KEY/)
    const version = await runCli(['--version'], { cwd: dir })
    assert.equal(version.code, 0)
    assert.match(version.stdout, /0\.2\.0/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('CLI still runs when invoked through a junction (as the global skill link does)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hypit-minimax-link-'))
  try {
    const linkedScripts = join(dir, 'linked-scripts')
    await symlink(dirname(SCRIPT), linkedScripts, 'junction')
    const linkedScript = join(linkedScripts, 'minimax-image.mjs')
    const version = await runNode([linkedScript, '--version'], { cwd: dir })
    assert.equal(version.code, 0, version.stderr)
    assert.match(version.stdout, /0\.2\.0/)
    const dry = await runNode([linkedScript, '--prompt', 'through a link', '--dry-run'], { cwd: dir })
    assert.equal(dry.code, 0, dry.stderr)
    assert.equal(JSON.parse(dry.stdout).payload.prompt, 'through a link')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

import { ensureLauncher, quoteWindowsArgument } from '../lib/install.js'

test('quotes Windows command-line arguments', () => {
  assert.equal(quoteWindowsArgument('plain'), 'plain')
  assert.equal(quoteWindowsArgument(''), '""')
  assert.equal(quoteWindowsArgument('hello world'), '"hello world"')
  assert.equal(quoteWindowsArgument('say"hello'), '"say\\"hello"')
})

test('installs a portable launcher and idempotent configuration', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-whale-launcher-'))
  context.after(() => rm(root, { recursive: true, force: true }))
  const homeDir = join(root, 'home')
  const desktopDir = join(root, 'desktop')
  const runtime = {
    argv: ['node.exe', 'C:\\Program Files\\dsh\\bin.js', 'web'],
    cwd: 'C:\\Workspace With Spaces',
    execArgv: ['--enable-source-maps'],
    execPath: 'C:\\Program Files\\nodejs\\node.exe',
  }
  const packageRoot = resolve('.')

  const first = await ensureLauncher({
    desktopDir,
    homeDir,
    packageRoot,
    platform: 'win32',
    runtime,
  })
  assert.equal(first.desktopCreated, true)
  assert.equal(existsSync(join(desktopDir, 'DeepSeek Harness.exe')), true)
  assert.equal(existsSync(join(desktopDir, 'Microsoft.Web.WebView2.Core.dll')), true)
  assert.equal(existsSync(join(first.installDir, 'WebView2Loader.dll')), true)

  const config = await readFile(join(first.installDir, 'launcher.ini'), 'utf8')
  assert.match(config, /^Url=http:\/\/127\.0\.0\.1:3080\//m)
  assert.match(config, /^CommandBase64=/m)
  assert.match(config, /^ArgumentsBase64=/m)
  assert.match(config, /^WorkingDirectoryBase64=/m)

  const second = await ensureLauncher({
    desktopDir,
    homeDir,
    packageRoot,
    platform: 'win32',
    runtime,
  })
  assert.equal(second.desktopCreated, false)
})

test('refuses to replace an unrelated desktop executable', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-whale-launcher-conflict-'))
  context.after(() => rm(root, { recursive: true, force: true }))
  const desktopDir = join(root, 'desktop')
  await writeFile(join(root, 'placeholder'), '')
  await import('node:fs/promises').then(({ mkdir }) => mkdir(desktopDir, { recursive: true }))
  await writeFile(join(desktopDir, 'DeepSeek Harness.exe'), 'unrelated')

  await assert.rejects(
    ensureLauncher({
      desktopDir,
      homeDir: join(root, 'home'),
      packageRoot: resolve('.'),
      platform: 'win32',
      runtime: {
        argv: ['node.exe', 'C:\\dsh\\bin.js', 'web'],
        cwd: 'C:\\workspace',
        execArgv: [],
        execPath: 'C:\\node.exe',
      },
    }),
    /refusing to overwrite an unrelated desktop file/u,
  )
})

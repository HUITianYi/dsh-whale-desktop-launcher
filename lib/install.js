import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_URL = 'http://127.0.0.1:3080/'
const LAUNCHER_FILES = [
  'DeepSeek Harness.exe',
  'Microsoft.Web.WebView2.Core.dll',
  'Microsoft.Web.WebView2.WinForms.dll',
  'WebView2Loader.dll',
]

/** Quote one argument for the Windows CommandLineToArgvW convention. */
export function quoteWindowsArgument(value) {
  const text = String(value)
  if (text.length > 0 && !/[\s"]/u.test(text)) return text

  let result = '"'
  let slashes = 0
  for (const character of text) {
    if (character === '\\') {
      slashes += 1
      continue
    }
    if (character === '"') {
      result += '\\'.repeat(slashes * 2 + 1) + '"'
      slashes = 0
      continue
    }
    result += '\\'.repeat(slashes) + character
    slashes = 0
  }
  result += '\\'.repeat(slashes * 2) + '"'
  return result
}

/** Encode arbitrary Unicode launcher values without relying on an INI code page. */
export function encodeConfigValue(value) {
  return Buffer.from(String(value), 'utf8').toString('base64')
}

/** Resolve the desktop known folder, with a portable fallback for tests. */
export function resolveDesktopDirectory(homeDir = homedir()) {
  if (process.platform === 'win32') {
    try {
      const output = execFileSync(
        'powershell.exe',
        ['-NoProfile', '-Command', '[Environment]::GetFolderPath("Desktop")'],
        { encoding: 'utf8', windowsHide: true },
      ).trim()
      if (output) return output
    } catch {
      // Fall through to the ordinary profile path when PowerShell is unavailable.
    }
  }
  return join(homeDir, 'Desktop')
}

function runtimeArguments(runtime) {
  const argv = [...runtime.argv]
  if (argv.length < 2) throw new Error('cannot derive the current dsh entry point')
  if (!isAbsolute(argv[1])) argv[1] = resolve(runtime.cwd, argv[1])
  return [...runtime.execArgv, ...argv.slice(1)]
}

async function copyOwnedFile(source, destination) {
  await mkdir(dirname(destination), { recursive: true })
  if (existsSync(destination)) {
    const [current, next] = await Promise.all([readFile(destination), readFile(source)])
    if (current.equals(next)) return false
  }
  await copyFile(source, destination)
  return true
}

async function removeOwnedFile(source, destination) {
  if (!existsSync(destination)) return false
  const [current, owned] = await Promise.all([readFile(destination), readFile(source)])
  if (!current.equals(owned)) return false
  await unlink(destination)
  return true
}

function createDesktopShortcut({ iconPath, shortcutPath, targetPath, workingDirectory }) {
  const script = [
    '$ErrorActionPreference = "Stop"',
    '$shortcutPath = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:DSH_LAUNCHER_SHORTCUT_B64))',
    '$targetPath = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:DSH_LAUNCHER_TARGET_B64))',
    '$workingDirectory = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:DSH_LAUNCHER_WORKDIR_B64))',
    '$iconPath = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:DSH_LAUNCHER_ICON_B64))',
    '$existed = Test-Path -LiteralPath $shortcutPath',
    '$shell = New-Object -ComObject WScript.Shell',
    '$shortcut = $shell.CreateShortcut($shortcutPath)',
    'if ($existed -and -not [String]::Equals($shortcut.TargetPath, $targetPath, [StringComparison]::OrdinalIgnoreCase)) { throw "refusing to overwrite an unrelated desktop shortcut: $shortcutPath" }',
    '$shortcut.TargetPath = $targetPath',
    '$shortcut.WorkingDirectory = $workingDirectory',
    '$shortcut.IconLocation = "$iconPath,0"',
    '$shortcut.Description = "Launch DeepSeek Harness"',
    '$shortcut.WindowStyle = 1',
    '$shortcut.Save()',
    'if ($existed) { "updated" } else { "created" }',
  ].join('; ')
  const output = execFileSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      script,
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        DSH_LAUNCHER_ICON_B64: encodeConfigValue(iconPath),
        DSH_LAUNCHER_SHORTCUT_B64: encodeConfigValue(shortcutPath),
        DSH_LAUNCHER_TARGET_B64: encodeConfigValue(targetPath),
        DSH_LAUNCHER_WORKDIR_B64: encodeConfigValue(workingDirectory),
      },
      windowsHide: true,
    },
  ).trim()
  return output === 'created'
}

/** Install or refresh the generated desktop launcher for the current dsh invocation. */
export async function ensureLauncher(options = {}) {
  const platform = options.platform ?? process.platform
  if (platform !== 'win32') return { installed: false, reason: 'windows-only' }

  const homeDir = options.homeDir ?? homedir()
  const desktopDir = options.desktopDir ?? resolveDesktopDirectory(homeDir)
  const packageRoot = options.packageRoot ?? resolve(fileURLToPath(new URL('..', import.meta.url)))
  const runtime = options.runtime ?? {
    argv: process.argv,
    cwd: process.cwd(),
    execArgv: process.execArgv,
    execPath: process.execPath,
  }
  const url = options.url ?? DEFAULT_URL
  const installDir = join(homeDir, '.dsh', 'whale-desktop-launcher')
  const sourceIcon = join(packageRoot, 'assets', 'whale-girl.ico')
  const installedLauncher = join(installDir, 'DeepSeek Harness.exe')
  const installedIcon = join(installDir, 'whale-girl.ico')
  const desktopLauncher = join(desktopDir, 'DeepSeek Harness.lnk')
  const argumentsText = runtimeArguments(runtime).map(quoteWindowsArgument).join(' ')
  const configText = [
    `Url=${url}`,
    `CommandBase64=${encodeConfigValue(runtime.execPath)}`,
    `ArgumentsBase64=${encodeConfigValue(argumentsText)}`,
    `WorkingDirectoryBase64=${encodeConfigValue(runtime.cwd)}`,
    '',
  ].join('\r\n')

  await mkdir(installDir, { recursive: true })
  for (const fileName of LAUNCHER_FILES) {
    await copyOwnedFile(join(packageRoot, 'assets', fileName), join(installDir, fileName))
  }
  await copyOwnedFile(sourceIcon, installedIcon)
  await writeFile(join(installDir, 'launcher.ini'), configText, 'utf8')
  await mkdir(desktopDir, { recursive: true })
  let legacyDesktopFilesRemoved = 0
  for (const fileName of LAUNCHER_FILES) {
    if (await removeOwnedFile(join(packageRoot, 'assets', fileName), join(desktopDir, fileName))) {
      legacyDesktopFilesRemoved += 1
    }
  }
  const desktopCreated = createDesktopShortcut({
    iconPath: installedIcon,
    shortcutPath: desktopLauncher,
    targetPath: installedLauncher,
    workingDirectory: installDir,
  })

  return {
    desktopCreated,
    desktopLauncher,
    installDir,
    installed: true,
    legacyDesktopFilesRemoved,
    url,
  }
}

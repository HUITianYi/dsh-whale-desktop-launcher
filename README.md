# DSH Whale Desktop Launcher

[中文](README.zh-CN.md) | English

<p align="center">
  <img src="assets/whale-girl.png" width="280" alt="Whale-girl desktop launcher icon">
</p>

A Windows desktop launcher plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). It keeps the launcher and WebView2 files under `~/.dsh/whale-desktop-launcher/`, creates a single icon-branded desktop shortcut, starts the local DSH Web service in the background when needed, and hosts the UI in its own WebView2 window.

This project is a fork of [`HUITianYi/dsh-whale-desktop-launcher`](https://github.com/HUITianYi/dsh-whale-desktop-launcher). The embedded WebView2 window and taskbar-grouping changes are maintained by dpskk2.

## Features

- One click starts or reconnects to `dsh web` without opening a terminal window.
- The embedded WebView2 window belongs to the launcher process, so a pinned taskbar icon does not split into a separate Edge group.
- The desktop contains only a shortcut; the executable, WebView2 libraries, icon, and configuration stay under the DSH home directory.
- The whale-girl PNG and multi-resolution ICO are bundled in the plugin.
- The current DSH executable, arguments, and working directory are captured when the bundle activates, so npm and source checkouts both work.
- Existing healthy servers are reused; a different service occupying the configured port fails visibly.
- The installer refuses to overwrite an unrelated desktop executable.
- No `preinstall`, `install`, `postinstall`, or `prepare` lifecycle scripts run during package installation.

## Requirements

- Windows 10 or Windows 11.
- DeepSeek Harness with the `web` profile.
- Microsoft Edge WebView2 Runtime.
- Node.js 22.19 or newer, as required by DSH.

## Install

Install the public repository directly into the Web profile:

```powershell
dsh plugin --profile web add github:dpskk2/dsh-launcher#v0.2.2
```

To inspect or develop the source locally, use the command appropriate for your shell.

PowerShell:

```powershell
git clone --branch v0.2.2 https://github.com/dpskk2/dsh-launcher.git "$HOME\.dsh\plugins\dsh-launcher"
dsh plugin --profile web add "$HOME\.dsh\plugins\dsh-launcher"
```

Command Prompt (`cmd.exe`):

```bat
git clone --branch v0.2.2 https://github.com/dpskk2/dsh-launcher.git "%USERPROFILE%\.dsh\plugins\dsh-launcher"
dsh plugin --profile web add "%USERPROFILE%\.dsh\plugins\dsh-launcher"
```

Restart `dsh web` once. Plugin activation writes the portable launcher configuration under `~/.dsh/whale-desktop-launcher/` and creates:

```text
Desktop\DeepSeek Harness.lnk
```

Double-click the desktop shortcut for later launches. Upgrading from v0.2.1 removes plugin-owned EXE and DLL copies from the desktop after verifying their contents.

## Optional whale-maid skin

The launcher works with the related non-commercial [`Small-tailqwq/dsh-deep-whale`](https://github.com/Small-tailqwq/dsh-deep-whale) skin:

```powershell
git clone https://github.com/Small-tailqwq/dsh-deep-whale "$HOME\.dsh\plugins\dsh-deep-whale"
dsh plugin --profile web add "$HOME\.dsh\plugins\dsh-deep-whale\maid-atelier"
```

That skin has its own CC BY-NC-SA 4.0 license and attribution requirements.

## Uninstall

Remove the DSH bundle:

```powershell
dsh plugin --profile web remove dsh-whale-desktop-launcher
```

The plugin deliberately does not delete user-facing files on unload. Remove these manually if desired:

```text
%USERPROFILE%\Desktop\DeepSeek Harness.lnk
%USERPROFILE%\.dsh\whale-desktop-launcher\
```

## Development

```powershell
npm run build:launcher
npm test
npm run pack:check
```

The prebuilt executable is committed under `assets/`, so installing from GitHub does not require build-script approval.

## Licenses

- Source code: [MIT](LICENSE).
- Whale-girl artwork: [CC BY-NC-SA 4.0](ASSET_LICENSE.md), non-commercial use only.

This is a community project and is not an official DeepSeek AI product.

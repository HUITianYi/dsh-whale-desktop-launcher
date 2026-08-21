# DSH 鲸鱼娘桌面启动器

适用于 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 Windows 桌面启动器插件。插件会在桌面创建快捷方式，双击后自动启动或连接 `dsh web`，并通过独立的 WebView2 窗口打开页面，无需显示终端窗口。

## 环境要求

- Windows 10 或 Windows 11
- 已配置 DeepSeek Harness `web` profile
- Microsoft Edge WebView2 Runtime
- Node.js 22.19 或更高版本

## 安装与使用

```powershell
dsh plugin --profile web add github:dpskk2/dsh-launcher#v0.2.2
```

安装后重启一次 `dsh web`。插件会创建桌面快捷方式 `DeepSeek Harness.lnk`，之后双击该快捷方式即可启动。

启动器及相关文件保存在：

```text
%USERPROFILE%\.dsh\whale-desktop-launcher\
```

## 卸载

```powershell
dsh plugin --profile web remove dsh-whale-desktop-launcher
```

如需彻底清理，请手动删除桌面快捷方式及以下目录：

```text
%USERPROFILE%\.dsh\whale-desktop-launcher\
```

## 许可证

- 源代码：[MIT](LICENSE)
- 鲸鱼娘图像：[CC BY-NC-SA 4.0](ASSET_LICENSE.md)，仅限非商业使用

本项目为社区项目，并非 DeepSeek AI 官方产品。

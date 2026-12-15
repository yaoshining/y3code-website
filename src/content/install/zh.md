---
title: 安装 Y3 Code
description: 选择适合你电脑的 Y3 Code 桌面安装包，或从开源仓库运行桌面开发版。
---

## 选择安装包

在[下载区](../#download)选择电脑的系统和芯片架构。标注为「开发构建」的文件来自 GitHub Actions，需要先登录 GitHub 再下载、解压。开发构建用于测试，可能未经签名，也会过期。下载前请核对来源为 `yaoshining/y3code`。

- **macOS**：打开苹果菜单中的「关于本机」。芯片是 Apple M 系列时选 Apple Silicon，处理器是 Intel 时选 Intel。打开 `.dmg`，将 Y3 Code 拖进「应用程序」。
- **Windows**：打开「设置 → 系统 → 系统信息」，查看「系统类型」。x64 处理器选 x64，ARM 处理器选 ARM64。运行解压后的 `.exe`。
- **Linux**：在终端运行 `uname -m`。结果为 `x86_64` 时选 x64，为 `aarch64` 时选 ARM64。给下载的 `.AppImage` 文件添加执行权限后再打开。

如果系统阻止打开安装包，请不要关闭系统安全保护。可以从源码运行，或在 [GitHub 上反馈问题](https://github.com/yaoshining/y3code/issues)。

## 从源码运行

如果对应的安装包暂不可用，先安装 [Vite+](https://viteplus.dev/guide/)，然后在终端运行：

```bash
git clone https://github.com/yaoshining/y3code.git
cd y3code
vp i
vp run dev:desktop
```

要使用浏览器打开工作台，将最后一行改为 `vp run dev`，然后打开终端输出的配对链接。

## 连接第一个 Agent

在运行 Y3 Code 的电脑上安装并登录你使用的编程助手。打开「设置 → 提供商」，选择已配置的提供商，或添加本地 ACP 命令。Y3 Code 不提供模型服务，也不要求使用 Codey。

[配置 Codey](https://github.com/yaoshining/y3code/blob/main/docs/user/providers-codey.md) · [添加 ACP 提供商](https://github.com/yaoshining/y3code/blob/main/docs/user/providers-acp.md)

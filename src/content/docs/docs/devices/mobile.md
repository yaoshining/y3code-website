---
title: iOS 与 Android 设备
description: 在会话旁打开 iOS 模拟器、Android 模拟器或 Android 真机，检查应用界面。
---

## 准备设备主机

- **iOS 模拟器**：需要 macOS 和 Xcode。
- **Android 模拟器**：安装 Android SDK 平台工具、模拟器和命令行工具，在 Android Studio 创建 AVD。确保主机能找到带 `libx264` 的 `ffmpeg`。
- **Android 真机**：安装平台工具，在自己的设备上开启 USB 调试并确认授权，不需要 `ffmpeg`。

安装工具或修改 `PATH` 后，重启对应环境的服务。

## 打开和关闭预览

在项目会话右侧选择「设备」，按提示完成首次设置。选择已运行的设备，或启动列表中的模拟器。关闭标签页只会停止画面传输，不会关机。

只有需要智能体操作设备时才开启相应权限。授权后重新启动已有智能体会话。鸿蒙设备的支持范围见[鸿蒙调试](../harmonyos/)。

---
title: iOS and Android devices
description: Inspect an app in an iOS Simulator, Android Emulator or on a physical Android device beside your thread.
---

## Prepare the device host

- **iOS Simulator** requires macOS and Xcode.
- **Android Emulator** requires Android SDK Platform-Tools, the emulator, command-line tools and an AVD created in Android Studio. Make sure the host can find `ffmpeg` with `libx264`.
- **Physical Android** requires Platform-Tools. Enable USB debugging on your device and approve the connection. You don’t need `ffmpeg`.

Restart the environment server after installing tools or changing `PATH`.

## Open and close a preview

Choose **Device** in the project thread’s right panel and complete the first-time setup. Attach to a running device or start a listed emulator. Closing the tab stops streaming without powering off the device.

Grant agent access only if you need automated control. Restart existing agent sessions after enabling it. See [HarmonyOS testing](../harmonyos/) for its separate limitations.

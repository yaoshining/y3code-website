---
title: Test HarmonyOS apps on macOS
description: HarmonyOS testing is local to the Mac desktop app. You can operate devices manually. Agent control and control from another client are not supported.
---

## Connect a device

Install DevEco Studio with the HarmonyOS SDK. Enable **Settings → Devices → Use devices** in Y3 Code and open **Device** beside a thread.

- **Emulator**: Create it in DevEco Studio’s Device Manager. Choose **Start** in Y3 Code and wait for local HDC to connect.
- **Physical device**: Authorize debugging and connect through HDC, then refresh the list. If a TV is missing, check the IP address and port shown in wireless debugging settings.

## Install and verify

Open **App controls**, install a signed and compatible `.hap`, then launch it with your project’s bundle and Ability names. Check logs or save a full-resolution screenshot.

Switch between flat and 3D views. Emulators and devices without live video use periodic screenshots. To access the coding workspace on a TV, see the [MateTV client](../../connect/matetv/).

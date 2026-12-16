---
title: Use Y3 Code on MateTV
description: The HarmonyOS TV app is a remote control. Your project and workspace stay on the host while the TV displays the interface.
---

## Prepare the TV and host

Follow the [TV build and installation guide](https://github.com/yaoshining/y3code/tree/main/apps/harmony) for your device. This app supports MateTV, not HarmonyOS phones or tablets. The host must serve the workspace at `/tv` and pairing at `/pair`.

## Add a host

On a trusted LAN, enter an address the TV can reach or paste a [one-time pairing link](../remote/). Keep the entire `/pair#…` fragment. Do not enter `localhost`: on a TV that refers to the TV itself. Use HTTPS across networks.

## Reconnect and exit

Follow the pairing prompts. The app returns to the last host on launch. Back closes overlays before navigating through browser history. Removing a recent host does not revoke access. Remove the TV’s session under **Sharing & access** on the host.

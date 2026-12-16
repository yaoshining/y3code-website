---
title: Connect to a remote environment
description: Your project and agents keep running on the host. Pair another computer or phone to continue the same thread.
---

## Pair on a trusted LAN

1. Keep the project host awake. In the desktop app, open **Settings → Sharing & access** and enable network access. The app may restart.
2. Create a one-time pairing link on the host. Give it only to the device you want to authorize. Do not publish links or QR codes.
3. Open the entire link on the other device or add it under **Settings → Environments**. Verify the host and project names before opening your thread.

## Connect across networks

LAN addresses usually won’t work outside the local network. Use a trusted private network, or try a [self-hosted Y3 Connect gateway](../gateway/) in a test environment. Use HTTPS across networks. Do not expose the workspace port directly.

## Handle a lost connection or device

Check that the host is online and the service is running. Generate a fresh pairing link if the old one expired. If you lose or retire a device, revoke its client session under **Sharing & access** on the host.

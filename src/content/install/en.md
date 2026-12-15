---
title: Install Y3 Code
description: Choose a Y3 Code desktop installer for your computer or run the desktop app from source.
---

## Choose an installer

Select your operating system and processor in [Downloads](../#download). Development builds come from GitHub Actions. Sign in to GitHub, download the archive, then extract it. These test builds can be unsigned and expire. Check that the source is `yaoshining/y3code`.

- **macOS**: Open About This Mac in the Apple menu. Choose Apple Silicon for an Apple M-series chip or Intel for an Intel processor. Open the `.dmg` and drag Y3 Code into Applications.
- **Windows**: Open Settings → System → About and check System type. Choose x64 for an x64 processor or ARM64 for an ARM processor. Run the extracted `.exe`.
- **Linux**: Run `uname -m` in a terminal. Choose x64 for `x86_64` or ARM64 for `aarch64`. Make the downloaded `.AppImage` executable before opening it.

If your system blocks the installer, keep your security protections enabled. You can run from source or [report an issue](https://github.com/yaoshining/y3code/issues).

## Run from source

If your installer is unavailable, install [Vite+](https://viteplus.dev/guide/) and run these commands in a terminal:

```bash
git clone https://github.com/yaoshining/y3code.git
cd y3code
vp i
vp run dev:desktop
```

To open the workspace in a browser, replace the last line with `vp run dev` and follow the pairing URL printed by the command.

## Connect your first agent

Install and sign in to a coding agent on the computer running Y3 Code. In Settings → Providers, select a configured provider or add a local ACP command. Y3 Code does not supply models or require Codey.

[Configure Codey](https://github.com/yaoshining/y3code/blob/main/docs/user/providers-codey.md) · [Add an ACP provider](https://github.com/yaoshining/y3code/blob/main/docs/user/providers-acp.md)

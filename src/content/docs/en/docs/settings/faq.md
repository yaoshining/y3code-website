---
title: Frequently asked questions
description: Troubleshoot downloads, agent sign-in and connections from another device.
---

## Why does a download require GitHub sign-in?

Development builds come from GitHub Actions, require sign-in and expire. If there is no current installer for your system, follow the [installation guide](../../../install/) to run from source.

## Do I need Codey?

No. Y3 Code is a coding workspace, not a model service. Choose [Claude Code](../../providers/claude/), [Codex](../../providers/codex/) or [an ACP agent](../../providers/acp/). Pricing and account requirements depend on the service.

## Why is the model list empty after sign-in?

Verify the environment hosting the project. Check the executable path and the configuration directory used during sign-in. Refresh the provider and start a new thread. For Codey, see [the setup guide](../../providers/codey/).

## Why can’t my phone connect?

Check that the host is awake, the service is running and your phone can reach the address. Generate a fresh pairing link if needed. See [remote access](../../connect/remote/). Never attach pairing codes, keys or complete login links to an issue.

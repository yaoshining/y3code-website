---
title: Connect via ACP
description: Use the Agent Client Protocol (ACP) to add other agents. They run on the project host, even when you connect from a phone.
---

## Add a registry agent

Open **Settings → Providers → Add provider → Show more**. Choose an agent from the [ACP Registry](https://agentclientprotocol.com/get-started/registry) that supports your host. Review its source, license and permissions before adding it.

## Use a local command

If you already have an ACP-compatible executable on the host, choose **Local ACP command**. Supply a name and the path to the executable. Enter one literal argument per line. Shell variables are not expanded.

## Verify the connection

Sign in from the provider’s account section. Refresh it and start a thread. Available models and commands depend on the agent. If the executable cannot be found, verify its path in a terminal on the host.

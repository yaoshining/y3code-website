---
title: Workflows
description: Workflows are a Labs feature for chaining agents, TypeScript steps and human approvals. Use a scheduled task for a single recurring prompt.
---

## Enable and define a workflow

Enable **Settings → Labs → Workflows** on the environment that will run it. Choose **Open workflows** in the command palette and open **Definitions**. Saving or deleting a definition in the app requires terminal access.

Start with a read-only flow such as “Collect test results → summarize failures → ask for review.” Define each step’s input, output and approval conditions. Keep credentials out of the definition.

## Follow a run

Select a run under **All runs** to see its steps and linked threads. Answer pending questions under **Needs you**. Completed steps have checkpoints so a run can resume after a server restart. Disabling Workflows pauses existing runs until you enable it again.

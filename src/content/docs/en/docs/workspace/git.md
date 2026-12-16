---
title: Git and worktrees
description: Git worktrees give a repository separate working directories. Use one for a fix while another holds a feature in progress.
---

## Choose a starting point

Confirm that your project is a Git repository. In a new thread, choose a separate worktree and check the base branch. It starts from the selected commit. Uncommitted changes in another directory are not copied.

If a task depends on uncommitted files, use the original worktree or review and commit the required edits first. Run `git status` in the terminal to check the branch and current changes.

## Inspect and clean up

Open **Settings → Maintenance → Worktree management**. Check the full path, linked threads, open terminals and local changes. Remove an eligible worktree only when you are sure nothing important is left in it.

Y3 Code checks each target again and uses non-forced removal. The local branch, commit history and main checkout remain. If a worktree stays in the list, check the reason before trying again.

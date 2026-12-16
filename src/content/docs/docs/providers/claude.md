---
title: Claude Code
description: Y3 Code 在项目主机上运行 Claude Code，使用该主机上的登录信息、技能和插件。
---

## 登录 Claude Code

在欢迎页选择 Claude Code，或打开「设置 → 智能体提供方」。按提示安装并选择 Claude 订阅或 Anthropic Console。登录在浏览器中的 claude.ai 完成，无需把账号密码发给智能体。

如果项目在另一台电脑上，可以在那台电脑的终端运行 `claude auth login`。如果浏览器提供一次性登录码，只在发起登录的应用中输入。

## 开始会话

刷新提供方状态，确认已登录。在目标项目中新建会话，选择 Claude Code 和模型。发送「请说明这个项目如何运行测试，先不要改代码」，确认它读到的是正确的项目。

## 检查用量

打开[用量](../../settings/usage/)，确认已允许读取 Claude Code 的用量记录。订阅额度和按 API 单价估算的费用是两种不同的指标。

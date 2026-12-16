---
title: 部署 Y3 Connect 网关
description: Y3 Connect 是自托管的多环境网关，目前处于开发者预览阶段。仅在测试环境中试用，不用于生产访问。
---

## 准备路由

以下示例使用同一台 Linux 主机上的 Docker Compose 和 Caddy。先阅读[部署说明](https://github.com/yaoshining/y3code/tree/main/infra/y3-connect)，准备一个由你控制的 HTTPS 域名。网关和反向代理必须可信。

在每台工作主机的本地服务读取 `/.well-known/t3/environment` 中的环境 ID。在仓库的 `infra/y3-connect/.env` 中设置映射，把示例地址和 ID 换成实际值：

```dotenv
Y3_CONNECT_ROUTES='{"https://code.example.com/e/office":"office-environment-id"}'
```

每台工作主机需要独立的路径和环境 ID。配置完成后，在 `infra/y3-connect` 目录运行 `docker compose up -d --build`。

## 验证网关

将该域名指向 Caddy，反向代理到 `127.0.0.1:17890`，不要对外开放此端口。检查并重载配置，再访问 `https://code.example.com/v1/y3-connect`，确认返回的服务名是 `y3-connect`、版本是 `1`。

## 绑定主机并配对设备

在网关目录为该路由生成一次性绑定码：

```sh
docker compose exec -T gateway node infra/y3-connect/src/main.ts binding-code --route https://code.example.com/e/office
```

打开桌面端「设置 → 共享与访问 → Y3 Connect」，输入网关地址（示例为 `https://code.example.com`，不带路径）和绑定码。隧道验证通过后核对公开地址。

绑定码只用于登记主机。客户端仍需[单独配对](../remote/)。关闭转发不会撤销已授权的设备，请在主机上分别管理客户端会话。

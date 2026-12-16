---
title: Deploy a Y3 Connect gateway
description: Y3 Connect is a self-hosted gateway for multiple environments. It is a developer preview. Use it for testing, not production access.
---

## Map your routes

This example uses Docker Compose and Caddy on the same Linux host. Read the [deployment guide](https://github.com/yaoshining/y3code/tree/main/infra/y3-connect) and prepare an HTTPS domain you control. You must trust the gateway and the reverse proxy.

On each project host, read the environment ID from the local server’s `/.well-known/t3/environment` endpoint. Set the route map in `infra/y3-connect/.env`, replacing the example URL and ID:

```dotenv
Y3_CONNECT_ROUTES='{"https://code.example.com/e/office":"office-environment-id"}'
```

Give each host a distinct path and environment ID. Run `docker compose up -d --build` from the `infra/y3-connect` directory.

## Verify the gateway

Point your domain at Caddy and reverse proxy to `127.0.0.1:17890`. Keep this port private. Validate and reload the configuration. Check that `https://code.example.com/v1/y3-connect` returns service `y3-connect` and version `1`.

## Enroll a host and pair devices

From the gateway directory, issue a single-use code for this route:

```sh
docker compose exec -T gateway node infra/y3-connect/src/main.ts binding-code --route https://code.example.com/e/office
```

Open **Settings → Sharing & access → Y3 Connect** on the desktop. Enter the gateway origin without a path (`https://code.example.com`) and the code. Once the tunnel is verified, check the public URL.

The binding code only enrolls the host. Clients still need to [pair separately](../remote/). Turning off forwarding does not revoke client sessions. Manage those sessions on the host.

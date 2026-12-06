---
title: 'Deployment Configs & CI/CD: Wrangler, Vercel, Netlify, Nginx & GitHub Actions'
description: 'Copy-pasteable production configurations for Cloudflare Workers (wrangler.jsonc), Vercel, Netlify, reverse proxies (Nginx/Caddy), and GitHub Actions CI/CD.'
category: 'Deployment & Tooling'
level: 'intermediate'
readTime: '11 min read'
---

Selecting a SvelteKit adapter is only half of production deployment. Each host also expects platform-specific configuration for bindings, routing rules, security headers, reverse-proxy forwarding, and automated CI/CD builds.

## 1. Cloudflare Workers (`wrangler.jsonc`)

With `@sveltejs/adapter-cloudflare`, **Workers Static Assets** serves prerendered HTML and `_app/` assets directly from the edge while your Worker handles SSR, Form Actions, and Remote Functions.

```jsonc
// wrangler.jsonc
{
	"$schema": "node_modules/wrangler/config-schema.json",
	"name": "my-sveltekit-app",
	"main": ".svelte-kit/cloudflare/_worker.js",
	"compatibility_date": "2026-01-01",
	"compatibility_flags": ["nodejs_compat"],
	"assets": {
		"directory": ".svelte-kit/cloudflare",
		"binding": "ASSETS"
	},
	"d1_databases": [
		{
			"binding": "DB",
			"database_name": "app-prod",
			"database_id": "00000000-0000-0000-0000-000000000000"
		}
	],
	"r2_buckets": [
		{
			"binding": "UPLOADS",
			"bucket_name": "app-uploads"
		}
	],
	"kv_namespaces": [
		{
			"binding": "SESSIONS",
			"id": "11111111111111111111111111111111"
		}
	]
}
```

Run `npx wrangler types` after editing `wrangler.jsonc` so `import { env } from 'cloudflare:workers'` and `App.Platform['env']` stay strictly typed.

---

## 2. Static Security Headers & Redirects (`_headers` & `_redirects`)

Cloudflare Workers Assets, Cloudflare Pages, and Netlify all read `_headers` and `_redirects` from your `static/` directory (or project root for Cloudflare):

```text
# static/_headers
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/_app/immutable/*
  Cache-Control: public, max-age=31536000, immutable
```

```text
# static/_redirects
/old-blog/*  /guides/:splat  301
/docs        /learn          302
```

---

## 3. Netlify (`netlify.toml`)

Use `netlify.toml` alongside `@sveltejs/adapter-netlify` to lock build commands, publish directories, Node versions, and edge/serverless routing:

```toml
# netlify.toml
[build]
  command = "pnpm build"
  publish = "build"

[build.environment]
  NODE_VERSION = "24"

[[headers]]
  for = "/_app/immutable/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[redirects]]
  from = "/legacy/*"
  to = "/guides/:splat"
  status = 301
```

---

## 4. Vercel (`vercel.json`)

While `@sveltejs/adapter-vercel` handles route configuration via `export const config` in `+page.server.ts` or `+server.ts`, `vercel.json` is ideal for global headers, redirects, and cron triggers:

```json
{
	"$schema": "https://openapi.vercel.sh/vercel.json",
	"regions": ["iad1"],
	"headers": [
		{
			"source": "/(.*)",
			"headers": [
				{ "key": "X-Content-Type-Options", "value": "nosniff" },
				{ "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
			]
		}
	],
	"crons": [
		{
			"path": "/api/cron/cleanup",
			"schedule": "0 3 * * *"
		}
	]
}
```

---

## 5. Reverse Proxy for `adapter-node` & `adapter-bun` (Caddy / Nginx)

When self-hosting on a VPS or Docker host, always terminate TLS at a reverse proxy and pass forwarded headers so SvelteKit's CSRF check (`ORIGIN`) and `event.getClientAddress()` work reliably.

### Caddy (`Caddyfile`)

```caddyfile
app.example.com {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000 {
		header_up X-Forwarded-Proto {scheme}
		header_up X-Forwarded-Host {host}
	}
}
```

### Nginx

```nginx
server {
	listen 443 ssl http2;
	server_name app.example.com;

	location / {
		proxy_pass http://127.0.0.1:3000;
		proxy_http_version 1.1;

		# Required for WebSockets & SSE
		proxy_set_header Upgrade $http_upgrade;
		proxy_set_header Connection "upgrade";
		proxy_buffering off;

		# Forwarded origin headers for SvelteKit
		proxy_set_header Host $host;
		proxy_set_header X-Real-IP $remote_addr;
		proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
		proxy_set_header X-Forwarded-Proto $scheme;
	}
}
```

Set matching runtime environment variables on the Node or Bun process:

```bash
ORIGIN=https://app.example.com
PROTOCOL_HEADER=x-forwarded-proto
HOST_HEADER=x-forwarded-host
ADDRESS_HEADER=x-forwarded-for
XFF_DEPTH=1
```

---

## 6. GitHub Actions CI/CD Pipeline

Run `svelte-check`, linting, and production builds on every pull request, then deploy automatically on `main`:

```yaml
# .github/workflows/ci-deploy.yml
name: Check & Deploy

on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm

      - run: pnpm install --frozen-lockfile
      - run: pnpm exec svelte-kit sync
      - run: pnpm check
      - run: pnpm build

  deploy-cloudflare:
    needs: verify
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

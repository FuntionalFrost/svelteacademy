---
title: 'SvelteKit Adapters & Production Deployment: All 7 Official Adapters'
description: 'Configure, optimize, and choose between adapter-auto, adapter-static, adapter-cloudflare, adapter-vercel, adapter-netlify, adapter-node, and adapter-bun in SvelteKit 3.'
category: 'Deployment & Tooling'
level: 'intermediate'
readTime: '12 min read'
---

SvelteKit decouples your application code from the runtime environment using **adapters** configured inside `vite.config.ts` via `sveltekit({ adapter: ... })`. Choosing the right adapter determines whether your app compiles to pure static HTML, serverless edge functions, or a long-lived Node/Bun server.

## 1. Adapter Comparison Matrix

| Adapter                        | Runtime                  | SSR & Actions            | Edge / Global           | Key Capabilities & Trade-offs                                        |
| :----------------------------- | :----------------------- | :----------------------- | :---------------------- | :------------------------------------------------------------------- |
| `@sveltejs/adapter-auto`       | Auto-detected            | Depends on host          | Depends on host         | Zero-config detection; no adapter options or platform types          |
| `@sveltejs/adapter-static`     | Static CDN               | Prerendered / SPA only   | Yes (CDN)               | Zero server cost; supports SPA `fallback` and `precompress`          |
| `@sveltejs/adapter-cloudflare` | Cloudflare Workers       | Yes (`worker: true`)     | Yes (300+ PoPs)         | `cloudflare:workers` `env`, Workers Static Assets, `platformProxy`   |
| `@sveltejs/adapter-vercel`     | Vercel Serverless / Bun  | Yes (per-route `config`) | Yes (Regions / Split)   | ISR (`isr`), image optimization, skew protection, `waitUntil`        |
| `@sveltejs/adapter-netlify`    | Netlify Functions / Edge | Yes (`edge` / Node)      | Optional (`edge: true`) | Netlify Forms, `_headers`/`_redirects`, per-route `split`            |
| `@sveltejs/adapter-node`       | Node.js Server           | Yes                      | Regional (Docker/VPS)   | Standalone server, custom `handler.js`, `precompress`, proxy headers |
| `@sveltejs/adapter-bun`        | Bun 1.4+                 | Yes                      | Regional (Docker/VPS)   | Native Bun HTTP server, `buildOptions.compile` single binary         |

---

## 2. `@sveltejs/adapter-auto` (Zero-Config Detection)

`adapter-auto` inspects your build environment and automatically installs and runs the matching official adapter for supported platforms:

- **Cloudflare Workers** (`@sveltejs/adapter-cloudflare`)
- **Netlify** (`@sveltejs/adapter-netlify`)
- **Vercel** (`@sveltejs/adapter-vercel`)
- **Azure Static Web Apps**, **SST**, **Google Cloud Run**, and **Render**

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-auto';

export default defineConfig({
	plugins: [sveltekit({ adapter: adapter() })]
});
```

### When to Switch Away from `adapter-auto`

`adapter-auto` accepts **no options** and provides **no platform-specific TypeScript types** (such as `App.Platform`). Once you need custom adapter options, local platform bindings, or explicit CI reproducibility, install and configure the target adapter directly.

---

## 3. `@sveltejs/adapter-static` (Static Sites & SPAs)

`adapter-static` prerenders your entire app (or builds a client-side SPA) for zero-compute CDN hosting on Cloudflare Pages/Workers Assets, GitHub Pages, S3, or Nginx.

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				fallback: '404.html', // or '200.html' for SPA mode
				precompress: false,
				strict: true
			})
		})
	]
});
```

### Key Options & Special Features

- **`pages` & `assets`** (default `'build'`): Output directories for HTML pages and static assets.
- **`fallback`** (default `undefined`): Generates an HTML fallback page (`'200.html'` or `'404.html'`) for non-prerendered routes in SPA mode. Make sure `ssr = false` is set in your root `+layout.ts` when building a pure SPA.
- **`precompress`** (default `false`): Pre-compresses assets and prerendered HTML with gzip and brotli (`.gz`, `.br`).
- **`strict`** (default `true`): Fails the build if any route is neither prerendered nor covered by `fallback`. Set `strict: false` only if you intentionally omit dynamic routes.
- **GitHub Pages & Subpaths**: Configure `paths.base` inside `vite.config.ts` (`sveltekit({ paths: { base: '/repo-name' } })`), add an empty `static/.nojekyll` file so `_app/` is served, and check `trailingSlash` (`'always'` or `'never'`) to match your host's URL normalization.

---

## 4. `@sveltejs/adapter-cloudflare` (Cloudflare Workers)

`adapter-cloudflare` builds your SvelteKit app for **Cloudflare Workers** with **Workers Static Assets** (replacing the deprecated `adapter-cloudflare-workers` and Pages-only workflows).

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-cloudflare';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				config: 'wrangler.jsonc',
				worker: true,
				platformProxy: {
					configPath: 'wrangler.jsonc',
					persist: true
				}
			})
		})
	]
});
```

### Key Options & Special Features

- **`worker`** (default `true`): Generates a Worker + Static Assets bundle. Set `worker: false` if you only need static asset output.
- **`config`**: Path to `wrangler.jsonc`, `wrangler.json`, or `wrangler.toml`.
- **`platformProxy`**: Emulates Cloudflare bindings (KV, D1, R2, Durable Objects, Queues) locally during `vite dev` and `vite preview` (`configPath`, `environment`, `persist`).
- **Bindings & Types**: Access bindings via `import { env } from 'cloudflare:workers'` (or `event.platform.env`), and run `npx wrangler types` to generate strict TypeScript definitions.
- **Headers, Redirects & Filesystem**: Place `_headers` and `_redirects` in the project root (or `static/`), and use `read` from `$app/server` instead of Node's `fs` to read imported static assets in Workers.

---

## 5. `@sveltejs/adapter-vercel` (Vercel Serverless & Edge)

`adapter-vercel` deploys SvelteKit routes as Vercel Functions and static assets, supporting both adapter-wide defaults and per-route `export const config` overrides.

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-vercel';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				runtime: 'nodejs24.x',
				regions: ['iad1'],
				split: false,
				images: {
					sizes: [640, 828, 1200, 1920],
					formats: ['image/avif', 'image/webp'],
					minimumCacheTTL: 300
				}
			})
		})
	]
});
```

### Key Options & Special Features

- **`runtime`**: Supports `'nodejs22.x'`, `'nodejs24.x'`, `'nodejs26.x'`, `'bun1.x'`, and `'bun1.4.x'` (also configurable per route).
- **`regions`**, **`memory`**, **`maxDuration`**, **`split`**: Control function placement, compute sizing, and whether routes bundle into separate functions (`split: true`) instead of one combined function.
- **Incremental Static Regeneration (`isr`)**: Configure `export const config = { isr: { expiration: 60, bypassToken, allowQuery } }` in `+page.server.ts` / `+server.ts` to cache dynamic responses at the edge and revalidate in the background.
- **Vercel Image Optimization (`images`) & Skew Protection**: Automatically serves optimized AVIF/WebP images and protects active client sessions from version mismatch during deployments.
- **Background Work & Assets**: Use `waitUntil` from `@vercel/functions` for non-blocking post-response tasks, and `read` from `$app/server` for bundled assets.

---

## 6. `@sveltejs/adapter-netlify` (Netlify Functions & Edge)

`adapter-netlify` targets Netlify Functions (Node.js) or Netlify Edge Functions (Deno).

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-netlify';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				edge: false,
				nodeVersion: 'nodejs24.x',
				split: false,
				publish: 'build'
			})
		})
	]
});
```

### Key Options & Special Features

- **`edge`** (default `false`): Runs SSR at the edge via Netlify Edge Functions (Deno) instead of Node.js Functions.
- **`nodeVersion`** (default `'nodejs24.x'`): Accepts `'nodejs22.x'` or `'nodejs24.x'` (cannot be combined with `edge: true`).
- **`split`** (default `false`): Splits each route into its own Netlify Function for smaller cold starts on large apps.
- **`publish`**: Directory for static build artifacts (must align with `netlify.toml`).
- **Netlify Forms, Headers & Context**: Prerender pages using Netlify Forms (`export const prerender = true`), define `_headers` / `_redirects` or `netlify.toml` rules, access `event.platform?.context` for Netlify runtime metadata, and use `read` from `$app/server` for static file reads.

---

## 7. `@sveltejs/adapter-node` (Node.js Servers & Docker)

`adapter-node` outputs a standalone, production-ready Node.js HTTP server (`build/index.js`) plus a composable `build/handler.js` middleware.

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-node';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				out: 'build',
				precompress: true,
				envPrefix: ''
			})
		})
	]
});
```

### Runtime Environment Variables & Special Features

- **Server Binding**: `PORT` (default `3000`), `HOST` (`0.0.0.0`), `SOCKET_PATH` (Unix socket), and systemd socket activation (`LISTEN_PID` / `LISTEN_FDS`).
- **Reverse Proxy & CSRF**: Always set `ORIGIN` (or `paths.origin`) behind a proxy, along with `PROTOCOL_HEADER`, `HOST_HEADER`, `PORT_HEADER`, `ADDRESS_HEADER`, and `XFF_DEPTH` so `event.url` and `event.getClientAddress()` are accurate.
- **Limits & Timeouts**: `BODY_SIZE_LIMIT` (default `512K`), `SHUTDOWN_TIMEOUT` (default `30`), `IDLE_TIMEOUT`, `KEEP_ALIVE_TIMEOUT`, and `HEADERS_TIMEOUT`.
- **Graceful Shutdown & Custom Server**: Listen to `process.on('sveltekit:shutdown', (reason) => ...)` to close DB pools cleanly, or mount `import { handler } from './build/handler.js'` inside an Express/Polka server (with `@polka/compression` if `precompress: true`).

### Containerized Deployment (`adapter-node` & Docker)

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN npm prune --production

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/build ./build
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000
CMD ["node", "build"]
```

---

## 8. `@sveltejs/adapter-bun` (Bun 1.4+ Native Server & Executables)

`adapter-bun` builds an optimized server powered by **Bun 1.4+**. Build with `bun run --bun build` and run with `bun ./build`.

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-bun';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				out: 'build',
				precompress: true,
				envPrefix: '',
				serverOptions: {
					port: 3000,
					reusePort: true,
					idleTimeout: 10
				},
				buildOptions: {
					compile: false, // set true or { outfile, target } for a standalone binary
					minify: true,
					bytecode: false,
					sourcemap: 'linked'
				}
			})
		})
	]
});
```

### Key Options & Special Features

- **`serverOptions`**: Configures `Bun.serve` (`hostname`, `port`, `unix`, `reusePort`, `ipv6Only`, `idleTimeout`, `maxRequestBodySize`, `development`).
- **`buildOptions.compile`**: Compiles your entire SvelteKit server and assets into a **single self-contained executable** (`compile: true` or `{ outfile: 'my-app', target: 'bun-linux-x64' }`), with optional `minify`, `bytecode`, and `sourcemap`.
- **Runtime Environment Variables**: Supports `HOST`, `PORT`, `SOCKET_PATH`, `REUSE_PORT`, `IPV6_ONLY`, `BODY_SIZE_LIMIT`, `CONNECTION_IDLE_TIMEOUT`, `ORIGIN`, proxy headers (`PROTOCOL_HEADER`, `HOST_HEADER`, `PORT_HEADER`, `ADDRESS_HEADER`, `XFF_DEPTH`), and `SHUTDOWN_TIMEOUT`.
- **Platform Access & Shutdown**: Access the Bun server instance via `event.platform?.server`, and hook `process.on('sveltekit:shutdown', ...)` for graceful teardown.

---

## 9. Dynamic Multi-Target Adapter Switching

Switch adapters dynamically in `vite.config.ts` using environment variables so one codebase can target static previews, Cloudflare Workers, or Node/Bun containers:

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import staticAdapter from '@sveltejs/adapter-static';
import nodeAdapter from '@sveltejs/adapter-node';
import cloudflareAdapter from '@sveltejs/adapter-cloudflare';
import vercelAdapter from '@sveltejs/adapter-vercel';
import netlifyAdapter from '@sveltejs/adapter-netlify';
import bunAdapter from '@sveltejs/adapter-bun';

const target = process.env.DEPLOY_TARGET || 'static';

function resolveAdapter() {
	switch (target) {
		case 'cloudflare':
			return cloudflareAdapter({ config: 'wrangler.jsonc' });
		case 'vercel':
			return vercelAdapter({ runtime: 'nodejs24.x' });
		case 'netlify':
			return netlifyAdapter({ edge: false });
		case 'node':
			return nodeAdapter({ out: 'build', precompress: true });
		case 'bun':
			return bunAdapter({ out: 'build', precompress: true });
		case 'static':
		default:
			return staticAdapter({ pages: 'build', assets: 'build', fallback: '404.html' });
	}
}

export default defineConfig({
	plugins: [sveltekit({ adapter: resolveAdapter() })]
});
```

---

## 10. Deployment Possibilities & Recommendations

1. **Documentation, Marketing Sites, & Jamstack Apps (`adapter-static`)**: Use `adapter-static` when content can be prerendered at build time or served as an SPA. Deploy to Cloudflare Workers Static Assets, GitHub Pages, Netlify, or any object storage + CDN for near-zero latency and zero server maintenance.
2. **Global Full-Stack Apps with Edge State (`adapter-cloudflare`)**: Choose `adapter-cloudflare` when you want global low-latency SSR paired with D1, KV, R2, or Durable Objects, without managing containers.
3. **Rapid Team Workflows, ISR & Image Optimization (`adapter-vercel` / `adapter-netlify`)**: Pick `adapter-vercel` for built-in ISR, AVIF/WebP image optimization, and preview deployments, or `adapter-netlify` if you rely on Netlify Forms, Edge Functions, and `_redirects` rules.
4. **Long-Lived Connections, Heavy Compute, & Self-Hosting (`adapter-node` / `adapter-bun`)**: Use `adapter-node` or `adapter-bun` when you need WebSockets, persistent background workers, custom Express/Polka middleware, unrestricted native binaries, or predictable VPS/Kubernetes pricing. Choose `adapter-bun` when you want faster startup/throughput or single-binary distribution via `buildOptions.compile`.
5. **Quick Prototypes (`adapter-auto`)**: Start with `adapter-auto` only for zero-config prototypes; graduate to an explicit adapter as soon as you configure platform bindings, headers, or runtime options.

---
title: 'SvelteKit Ecosystem Integrations: Tailwind, ESLint, DevTools, Drizzle, Better Auth, Vitest, Playwright & MDsveX'
description: 'Official sv add setup and production configurations for Tailwind CSS v4, Prettier & ESLint, @sveltejs/vite-devtools-svelte, Drizzle ORM, Better Auth, Vitest, Playwright, and MDsveX.'
category: 'Deployment & Tooling'
level: 'intermediate'
readTime: '14 min read'
date: '2026-12-25'
---

Svelte's `sv add` CLI configures official ecosystem integrations directly inside your SvelteKit 3 `vite.config.ts` and `src/` layout—keeping styling, linting, dev inspection, databases, auth, testing, and markdown content aligned out of the box.

## 1. SvelteKit + Tailwind CSS v4

```sh
npx sv add tailwindcss="plugins:typography"
```

This installs `@tailwindcss/vite` (plus optional `@tailwindcss/typography` or `@tailwindcss/forms`), wires the Vite plugin into `vite.config.ts`, creates `src/routes/layout.css`, and imports it in `src/routes/+layout.svelte`:

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()]
});
```

```css
/* src/routes/layout.css */
@import 'tailwindcss';
@plugin '@tailwindcss/typography';
```

---

## 2. SvelteKit + Prettier & ESLint

```sh
npx sv add prettier eslint
```

You get flat ESLint 9/10 configuration (`eslint-plugin-svelte` + `eslint-config-prettier`), `prettier-plugin-svelte`, and `prettier-plugin-tailwindcss` (when Tailwind is present):

```js
// eslint.config.js
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import ts from 'typescript-eslint';

export default ts.config(
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	prettier,
	...svelte.configs.prettier
);
```

Run `pnpm lint` (`prettier --check . && eslint .`) in CI and `pnpm format` (`prettier --write .`) before committing.

---

## 3. SvelteKit + Svelte DevTools (`@sveltejs/vite-devtools-svelte`)

```sh
npx sv add devtools="plugins:vitest,oxc,rolldown,vite"
```

[Svelte DevTools](https://github.com/sveltejs/vite-devtools-svelte) integrates with [Vite DevTools](https://devtools.vite.dev) (`@vitejs/devtools` + `@sveltejs/vite-devtools-svelte` added in the required plugin order in `vite.config.ts`) to give you:

- An **in-page development dock** inspecting Svelte 5 components, runes/reactivity graphs, routing, and performance.
- Direct browser access to the Svelte panels at **`/.svelte-devtools/`**.
- A **development-time MCP endpoint** for live Svelte diagnostics.

---

## 4. SvelteKit + Drizzle ORM

```sh
npx sv add drizzle="database:postgresql+client:postgres.js+docker:yes"
```

Supports PostgreSQL (`postgres.js`, `neon`), MySQL (`mysql2`, `planetscale`), and SQLite (`better-sqlite3`, `libsql`, `turso`). It keeps database credentials in `.env` (`$app/env/static/private` or `$app/env/dynamic/private`), isolates queries in `src/lib/server/db/`, and configures `drizzle.config.ts`:

```ts
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	dialect: 'postgresql',
	dbCredentials: { url: process.env.DATABASE_URL },
	verbose: true,
	strict: true
});
```

Use `pnpm drizzle-kit generate` and `pnpm drizzle-kit migrate` (or `push` during prototyping) to evolve your schema.

---

## 5. SvelteKit + Better Auth

```sh
npx sv add better-auth="demo:password,github"
```

Better Auth integrates natively with Drizzle and SvelteKit's `hooks.server.ts`:

```ts
// src/lib/server/auth.ts
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db';

export const auth = betterAuth({
	database: drizzleAdapter(db, { provider: 'pg' }),
	emailAndPassword: { enabled: true },
	plugins: [sveltekitCookies(getRequestEvent)]
});
```

Mount `svelteKitHandler` in `src/hooks.server.ts` so auth endpoints (`/api/auth/*`) and `event.locals.session` / `event.locals.user` run automatically on every request:

```ts
// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';
import { building } from '$app/environment';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { auth } from '#lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });
	event.locals.session = session?.session ?? null;
	event.locals.user = session?.user ?? null;

	return svelteKitHandler({ event, resolve, auth, building });
};
```

---

## 6. SvelteKit + Vitest

```sh
npx sv add vitest="usages:unit,component"
```

This configures client/server-aware `test.projects` inside `vite.config.ts`—running `*.svelte.test.ts` component and rune tests in real Chromium (`vitest-browser-svelte`) and `*.test.ts` server tests in Node:

```ts
// vite.config.ts (test section)
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: { enabled: true, provider: 'playwright', instances: [{ browser: 'chromium' }] },
					include: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
```

---

## 7. SvelteKit + Playwright

```sh
npx sv add playwright="demo:yes"
```

Generates `playwright.config.ts` wired to build and preview your production app before running `e2e/` browser tests:

```ts
// playwright.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
	webServer: {
		command: 'npm run build && npm run preview',
		port: 4173
	},
	testDir: 'e2e'
});
```

---

## 8. SvelteKit + MDsveX

```sh
npx sv add 'mdsvex=plugins:callouts,toc'
```

[MDsveX](https://mdsvex.pngwn.at/) compiles `.svx` (or `.md`) files into full Svelte 5 components—supporting YAML frontmatter, embedded interactive Svelte components, first-party plugins (`callouts`, `toc`, `anchors`, `code-blocks`), Prettier formatting, and Vite `?metadata` glob imports for instant guide/blog indexes:

```ts
// Lazy-load MDsveX guides while eagerly reading frontmatter metadata
const metadataModules = import.meta.glob('/src/lib/content/guides/*.md', {
	eager: true,
	query: '?metadata',
	import: 'default'
});
const bodyModules = import.meta.glob('/src/lib/content/guides/*.md');
```

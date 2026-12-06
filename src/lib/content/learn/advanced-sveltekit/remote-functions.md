---
title: Remote Functions ($app/server)
description: Type-safe client-server communication with query, form, command, and prerender functions in .remote.ts modules.
trackId: advanced-sveltekit
level: advanced
readTime: 7 min read
---

# Remote Functions (`$app/server`)

**Remote Functions** provide end-to-end type-safe RPC communication between client components and the server. Exported from `.remote.ts` modules, they can be imported and called anywhere in your app, while always executing securely on the server with full access to `#lib/server` modules and `$app/env/private`.

---

## 1. Enabling Remote Functions in `vite.config.ts`

Remote functions are currently experimental and opt-in alongside Svelte 5's `async` template support:

```ts
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			experimental: {
				remoteFunctions: true
			},
			compilerOptions: {
				experimental: {
					async: true
				}
			}
		})
	]
});
```

---

## 2. The Four Flavors of `$app/server`

Remote functions live in any `*.remote.ts` file inside `src/` (outside `src/lib/server/`):

| Helper            | Purpose                                                                         | Execution Context                 |
| :---------------- | :------------------------------------------------------------------------------ | :-------------------------------- |
| **`query()`**     | Read dynamic server data with automatic request deduplication & caching         | Runtime Server (SSR / Fetch)      |
| **`form()`**      | Progressive-enhancement form mutations with `FormData` validation               | Runtime Server (Works without JS) |
| **`command()`**   | Imperative server mutations callable from any event handler                     | Runtime Server (Fetch RPC)        |
| **`prerender()`** | Build-time data fetching baked into static assets (works with `adapter-static`) | Build Time                        |

> [!TIP]
> `query.batch()` automatically groups simultaneous queries in the same macrotask to eliminate N+1 database queries, while `query.live()` streams real-time updates from an `async function*` generator.

---

## 3. Reading Data with `query()` & Standard Schema Validation

Validate arguments with any Standard Schema library (such as **Valibot** or **Zod**) and call the remote function directly inside a Svelte 5 component:

```ts
// src/routes/posts/data.remote.ts
import { error } from '@sveltejs/kit';
import { query } from '$app/server';
import * as db from '#lib/server/database.js';
import * as v from 'valibot';

export const getPosts = query(async () => {
	return await db.sql`SELECT title, slug FROM post ORDER BY published_at DESC`;
});

export const getPost = query(v.string(), async (slug) => {
	const [post] = await db.sql`SELECT * FROM post WHERE slug = ${slug}`;
	if (!post) error(404, 'Not found');
	return post;
});
```

```svelte
<!-- src/routes/posts/+page.svelte -->
<script lang="ts">
	import { getPosts } from './data.remote';
</script>

<h1>Recent Posts</h1>

<ul>
	{#each await getPosts() as post (post.slug)}
		<li><a href="/posts/{post.slug}">{post.title}</a></li>
	{/each}
</ul>

<button onclick={() => getPosts().refresh()}>Refresh Posts</button>
```

> [!NOTE]
> Pending promises and errors thrown by `await getPosts()` are automatically caught by the nearest `<svelte:boundary>`.

---

## 4. Static Sites vs. Live Full-Stack Backends

- On static sites built with `@sveltejs/adapter-static` (like **SvelteAcademy**), use `prerender()` from `$app/server` for build-time data — runtime `query()`, `form()`, and `command()` require a server adapter (`adapter-cloudflare`, `adapter-node`, or `adapter-vercel`).
- Want to explore a **live full-stack backend** with server hooks, Drizzle ORM, Better-Auth, and edge RPC in action? Check out the [SuperSvelte companion stack](https://supersvelte.netlify.app).

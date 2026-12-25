---
title: 'Caching, Performance & Core Web Vitals in SvelteKit'
description: 'Optimize LCP, INP, and CLS in SvelteKit with HTTP Cache-Control headers, fine-grained invalidation, link preloading, lazy chunks, and asset optimization.'
category: 'Architecture & Performance'
level: 'intermediate'
readTime: '11 min read'
date: '2026-12-09'
---

Svelte 5 compiles components into minimal, fine-grained DOM operations without a virtual DOM runtime. Pairing that lean baseline with SvelteKit's HTTP caching, link preloading, and code splitting keeps **LCP**, **INP**, and **CLS** consistently green.

## 1. HTTP Response Caching (`setHeaders` & `Cache-Control`)

In `+page.server.ts` or `+server.ts`, use `setHeaders` so CDNs (Cloudflare, Vercel, Netlify) cache rendered responses while revalidating in the background:

```ts
// src/routes/guides/+page.server.ts
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({
		'cache-control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400'
	});

	return {
		generatedAt: Date.now()
	};
};
```

> [!IMPORTANT]
> Never set `public` cache headers on routes that read user-specific cookies or `event.locals.user`. Use `private, no-store` for authenticated pages.

---

## 2. Fine-Grained Data Invalidation (`depends` & `invalidate`)

Avoid calling `invalidateAll()` when only one slice of page data changed. Register a custom dependency key in `load` and target it after a mutation:

```ts
// src/routes/dashboard/+page.ts
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ depends, fetch }) => {
	depends('app:metrics');
	const metrics = await fetch('/api/metrics').then((r) => r.json());
	return { metrics };
};
```

```ts
// Inside a Svelte component after updating data:
import { invalidate } from '$app/navigation';

await invalidate('app:metrics');
```

---

## 3. Link Preloading (`data-sveltekit-preload-*`)

SvelteKit preloads both **code** and **`load` data** before the user finishes clicking:

- `data-sveltekit-preload-data="hover"` (default on `<body>` in starter templates): Starts fetching on pointer hover or touchstart.
- `data-sveltekit-preload-data="tap"`: Delays data fetching until pointerdown—better for heavy pages or rate-limited APIs.
- `data-sveltekit-preload-code="viewport"`: Prefetches route JS chunks as links scroll into view without triggering server `load` functions.

```svelte
<a href="/guides/sveltekit-databases-and-object-storage" data-sveltekit-preload-data="hover">
	Read Storage Guide
</a>
```

---

## 4. Lazy Code Splitting (`import.meta.glob`)

Never eagerly bundle dozens of markdown files or heavy charts into a shared route chunk. Use lazy `import.meta.glob` so Vite emits a separate chunk per route:

```ts
// Lazy: Vite creates one chunk per .md file
const modules = import.meta.glob('/src/lib/content/learn/*/*.md');

const mod = await modules[`/src/lib/content/learn/${track}/${slug}.md`]();
```

---

## 5. Font Preloading, Diagnostics & Waterfall Prevention

### Preloading Fonts in `hooks.server.ts`

SvelteKit preloads JS and CSS automatically, but skips fonts by default so unused weights aren't downloaded. Opt critical fonts in via `resolve(event, { preload })`:

```ts
// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	return resolve(event, {
		preload: (asset) => {
			if (asset.type === 'font') {
				return (
					asset.filename === 'node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2'
				);
			}
			return true;
		}
	});
};
```

### Preventing Waterfalls & Instrumenting Production

- **Test in `vite preview`**, never `dev`, when measuring Lighthouse or WebPageTest metrics.
- **Prevent request waterfalls**: Fetch backend dependencies in server `load` functions (ideally in a single DB join or `Promise.all`) instead of chaining sequential client fetches.
- **Instrument & audit**: Add `Server-Timing` headers or OpenTelemetry for slow APIs, inspect bundle composition with `rollup-plugin-visualizer`, and offload heavy third-party scripts with Partytown.

---

## 6. Core Web Vitals Checklist (LCP, INP, CLS)

- **LCP (Largest Contentful Paint)**: Prerender static marketing/docs routes (`export const prerender = true`), inline critical fonts (`@fontsource-variable/*`), and avoid blocking `load` waterfalls by streaming non-critical promises.
- **INP (Interaction to Next Paint)**: Keep `$effect` blocks small and untrack unrelated reads (`untrack()`). Offload heavy parsing or syntax highlighting out of main-thread click handlers.
- **CLS (Cumulative Layout Shift)**: Always provide explicit `width`/`height` or `aspect-ratio` on `<img>` and `<video>`, and reserve space for streamed `{#await}` skeletons so content never jumps when promises resolve.

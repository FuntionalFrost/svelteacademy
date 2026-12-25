---
title: 'SvelteKit Assets, Images, Icons & Technical SEO'
description: 'Optimize images with @sveltejs/enhanced-img and CDNs, choose fast CSS/Iconify icon workflows, and implement SvelteKit SEO with trailingSlash, <svelte:head>, and sitemaps.'
category: 'Architecture & Performance'
level: 'intermediate'
readTime: '12 min read'
date: '2026-12-25'
---

Fast media delivery, lightweight icon tooling, and clean HTML metadata are foundational to Core Web Vitals and search visibility in SvelteKit.

## 1. Images: Vite Assets, `@sveltejs/enhanced-img` & CDNs

### Built-In Vite Asset Imports

Importing static images from `#lib/assets/` lets Vite hash filenames for immutable caching and inline tiny assets automatically:

```svelte
<script lang="ts">
	import logo from '#lib/assets/logo.png';
</script>

<img alt="SvelteAcademy logo" src={logo} />
```

### Build-Time Optimization with `@sveltejs/enhanced-img`

Install `@sveltejs/enhanced-img` (`npx sv add enhanced-img`) and place `enhancedImages()` **before** `sveltekit()` in `vite.config.ts`:

```ts
// vite.config.ts
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [enhancedImages(), sveltekit()]
});
```

Use `<enhanced:img>` in templates to generate `<picture>` elements with `.avif`/`.webp` sources, responsive `srcset` widths, stripped EXIF metadata, and automatic `width`/`height` attributes (preventing CLS):

```svelte
<!-- Provide a 2x source image; specify sizes for large hero images -->
<enhanced:img
	src="./hero.png?w=1280;640;400"
	sizes="(min-width: 1080px) 1280px, 100vw"
	fetchpriority="high"
	alt="Hero banner"
/>
```

- **Dynamic imports**: Append `?enhanced` (`import pic from './pic.jpg?enhanced'`) or use `import.meta.glob(..., { eager: true, query: { enhanced: true } })`.
- **Per-image transforms**: Append query directives such as `?blur=15`.
- **Important `sizes` rule**: Avoid `em`/`rem` in `sizes` if you alter root `html { font-size }`, because the browser's HTML preloader evaluates `rem` against the user's default font size before CSS loads.
- **LCP image**: Set `fetchpriority="high"` and omit `loading="lazy"` on above-the-fold hero images.

### Dynamic CMS / Database Images

For images stored outside the repo (CMS, S3, R2), use a CDN image pipeline with **`@unpic/svelte`** or provider SDKs like Cloudinary.

---

## 2. Icons: CSS vs. Component Libraries

- **Pure CSS Icons (Recommended for large icon sets)**: Tools like **Iconify** with its Tailwind CSS or UnoCSS plugin render icons as pure CSS classes—zero component imports and zero Vite compile overhead.
- **Svelte Component Icon Libraries**: Avoid icon packages that ship thousands of individual `.svelte` files if they are imported via barrel files, as they can significantly slow down Vite's dependency pre-bundling during dev.

---

## 3. Technical SEO in SvelteKit

SvelteKit ships strong SEO defaults—**SSR** (never disable it for public pages) and **URL normalization** via `trailingSlash` (`'never'`, `'always'`, or `'ignore'`) to prevent duplicate-content URLs.

### Dynamic `<title>` & `<meta>` via `page.data`

Return `seo` metadata from `+page.ts` / `+page.server.ts` and render it once in your root `+layout.svelte` using `page.data` from `$app/state`:

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.data.seo?.title ?? 'SvelteAcademy'}</title>
	{#if page.data.seo?.description}
		<meta name="description" content={page.data.seo.description} />
	{/if}
</svelte:head>
```

### Dynamic `sitemap.xml` Endpoint

Expose an XML sitemap from `src/routes/sitemap.xml/+server.ts` (prerendered for static sites or dynamic for CMS-backed apps):

```ts
// src/routes/sitemap.xml/+server.ts
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = async ({ url }) => {
	const pages = ['/', '/learn', '/guides', '/cheatsheet'];
	const urls = pages.map((path) => `<url><loc>${url.origin}${path}</loc></url>`).join('');

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
		{ headers: { 'Content-Type': 'application/xml' } }
	);
};
```

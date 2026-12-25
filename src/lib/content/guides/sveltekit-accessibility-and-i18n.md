---
title: 'Accessibility (a11y) & Internationalization (i18n) in SvelteKit'
description: 'Leverage Svelte compile-time a11y checks, accessible dialogs and focus management after navigation, and type-safe i18n routing with Paraglide JS and reroute.'
category: 'Architecture & Performance'
level: 'intermediate'
readTime: '11 min read'
date: '2026-12-09'
---

Svelte treats accessibility as a first-class compiler concern, while SvelteKit provides `afterNavigate`, `hooks.server.ts`, and the `reroute` hook to build accessible, multi-language applications without layout flicker.

## 1. Compile-Time Accessibility Checks

Svelte's compiler emits build-time warnings for common accessibility mistakes—catch them early in CI by keeping `svelte-check` green:

- Missing `alt` attributes on `<img>` or non-descriptive labels (`alt="image"`).
- Clickable `<div>` or `<span>` elements without semantic `<button>` / `<a>` tags or keyboard handlers.
- Missing `<label for="...">` associations or ARIA attributes on icon-only buttons.
- Positive `tabindex` values (`tabindex="1"`) that break natural keyboard order.

```svelte
<!-- Prefer native elements over ARIA role workarounds -->
<button type="button" aria-label="Close modal" onclick={close}>
	<XIcon aria-hidden="true" />
</button>
```

---

## 2. Built-In Route Announcements, Focus Management & Modals

Use the native HTML `<dialog>` element (`showModal()`) for accessible modals—it gives you built-in focus trapping, `Escape` dismissal, and `::backdrop` styling with zero library overhead.

During client-side routing, SvelteKit **automatically** injects an `aria-live` route announcer that reads the page's `<title>` (so always provide a unique `<svelte:head><title>...</title></svelte:head>` per page) and resets focus to `<body>` (or an `autofocus` element) after navigation and enhanced form submissions.

Customize focus behavior with `afterNavigate` or preserve scroll and focus on programmatic navigation with `goto(url, { reset: false })`:

```ts
import { afterNavigate, goto } from '$app/navigation';

afterNavigate(() => {
	const target = document.querySelector<HTMLElement>('.focus-me');
	target?.focus();
});

// Keep current scroll position and focused element when updating filters/tabs
await goto('/guides?category=runes', { reset: false });
```

---

## 3. Internationalization (i18n) in SvelteKit

Modern SvelteKit apps typically use **Paraglide JS** (`@inlang/paraglide-js`) for zero-runtime-overhead, tree-shakeable message functions paired with SvelteKit's `reroute` hook.

### Locale Routing with `src/hooks.ts` (`reroute`)

The universal `reroute` hook translates localized URLs (like `/de/preise` or `/es/precios`) to a single canonical SvelteKit route (`/pricing`) before matching files:

```ts
// src/hooks.ts
import type { Reroute } from '@sveltejs/kit';

const localizedRoutes: Record<string, string> = {
	'/de/preise': '/pricing',
	'/es/precios': '/pricing'
};

export const reroute: Reroute = ({ url }) => {
	return localizedRoutes[url.pathname] ?? url.pathname;
};
```

### Setting `<html lang="...">` in `src/hooks.server.ts`

Replace the `%lang%` placeholder in `src/app.html` dynamically per request so screen readers and search engines always receive the active locale:

```ts
// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	const lang = event.url.pathname.startsWith('/de') ? 'de' : 'en';

	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', lang)
	});
};
```

---

## 4. Production a11y & i18n Checklist

1. **Keyboard-Only Smoke Test**: Verify every interactive widget (`⌘K` palette, accordions, tabs, drawers) can be opened, navigated, and closed with `Tab`, `Enter`, `Space`, and `Escape`.
2. **Color Contrast & Reduced Motion**: Respect `@media (prefers-reduced-motion: reduce)` on Svelte transitions and verify OKLCH contrast ratios in both light and dark modes.
3. **Localized Metadata**: Translate `<title>`, `<meta name="description">`, and `<link rel="alternate" hreflang="...">` tags per locale route.

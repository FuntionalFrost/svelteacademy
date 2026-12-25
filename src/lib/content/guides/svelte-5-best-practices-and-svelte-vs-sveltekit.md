---
title: 'Svelte 5 Best Practices & Svelte vs. SvelteKit'
description: 'Know when to use standalone Svelte vs. SvelteKit 3, and apply modern Svelte 5 best practices for $state.raw, writable $derived, $effect alternatives, createContext, and Async Svelte.'
category: 'Svelte 5 Runes'
level: 'intermediate'
readTime: '12 min read'
date: '2026-12-25'
---

Svelte is the UI compiler and component runtime; SvelteKit is the full-stack application framework built on top of it. Pairing Svelte 5's fine-grained runes with SvelteKit 3's routing and rendering gives you both lean client bundles and full-stack capabilities.

## 1. Svelte vs. SvelteKit

| Capability           | Standalone Svelte (`vite` + `@sveltejs/vite-plugin-svelte`) | SvelteKit 3 (`sveltekit()`)                                                  |
| :------------------- | :---------------------------------------------------------- | :--------------------------------------------------------------------------- |
| **Primary Use Case** | Embeddable widgets, browser extensions, pure client SPAs    | Full websites, SaaS apps, docs, APIs, SSR/SSG/edge apps                      |
| **Routing**          | Bring your own client router                                | File-system routing, layouts, param matchers, `reroute`                      |
| **Rendering**        | Client-side only (CSR)                                      | SSR, SSG/prerendering, SPA fallback, streaming                               |
| **Backend & Data**   | External API required                                       | `load` functions, Form Actions, `+server.ts`, `$app/server` Remote Functions |
| **Deployment**       | Static bundle (`dist/`)                                     | 7 official adapters (Static, Cloudflare, Vercel, Netlify, Node, Bun, Auto)   |

Choose **standalone Svelte** only when you are embedding a widget into an existing non-Svelte host or building a strictly client-only tool. For almost every web app—even static sites—**SvelteKit** is recommended for its routing, preloading, SEO, and zero-config prerendering.

---

## 2. Runes Best Practices

### `$state` vs. `$state.raw`

Only mark variables with `$state` when changing them should trigger `$derived`, `$effect`, or template updates. Deeply proxying large API payloads (`$state({...})`) adds proxy overhead; if you only **reassign** the whole object/array rather than mutating nested properties, use `$state.raw`:

```ts
let users = $state.raw<User[]>([]);

// Reassignment triggers updates cleanly without deep proxy overhead
users = await fetch('/api/users').then((r) => r.json());
```

### `$derived`, Writable Deriveds & Non-Deep Objects

Always compute derived values with `$derived(...)` or `$derived.by(() => ...)`—never synchronize state inside `$effect`:

```ts
let count = $state(2);
let doubled = $derived(count * 2);

// Deriveds are writable, but re-evaluate whenever `count` changes
doubled = 10;
```

Note that if a `$derived` expression returns an object or array, it is returned **as-is** (not wrapped in a deep proxy).

### `$effect` as an Escape Hatch

Effects do **not** run on the server, so never wrap an `$effect` body in `if (browser) { ... }`. Before reaching for `$effect`, prefer:

- **`{@attach ...}`** for syncing DOM elements to external libraries (like D3 or charting libs)
- **Event handlers** (`onclick`, etc.) or **function bindings** (`bind:value={get, set}`) for user interactions
- **`$inspect(...)`** and **`$inspect.trace(label)`** (placed as the first line of `$effect` or `$derived.by`) to trace which dependency triggered a re-run
- **`createSubscriber`** from `svelte/reactivity` to bridge external event emitters/subscriptions into runes

### `$props` Reactivity

Treat props as reactive inputs that can change at any time—derive dependent values with `$derived` instead of reading them once:

```svelte
<script lang="ts">
	let { type }: { type: 'danger' | 'ok' } = $props();

	// Updates automatically if `type` changes
	let color = $derived(type === 'danger' ? 'red' : 'green');
</script>
```

---

## 3. Templates, Styling & Context Best Practices

- **Keyed `#each` blocks**: Always key loops with a unique ID (`#each items as item (item.id)`), **never** the array index. Avoid destructuring items (`as { count }`) if you need to mutate fields via `bind:value={item.count}`.
- **`#key` block cost**: `#key expr` destroys and remounts everything inside it whenever `expr` changes. Use it for re-triggering transitions, not as a workaround for missing `$derived` values.
- **Styling with JS & Child Components**: Pass CSS variables via `style:--columns={columns}` on elements, or pass custom properties (`<Child --color="red" />`) to child components. Fall back to `.parent :global { ... }` only when styling third-party components.
- **`createContext` over Shared Module State**: Prefer `createContext` (for type-safe context) over module-level `$state` in SSR apps so user state never leaks across concurrent server requests.

---

## 4. Async Svelte (5.36+) & Avoiding Legacy Patterns

In **Svelte 5.36+**, you can opt into `experimental.async` (in `vite.config.ts`) to use **`await` expressions** directly inside components and **`hydratable`** for async SSR state.

For all new Svelte 5 code, avoid legacy Svelte 4 patterns:

- Use `$state` instead of top-level `let` reactivity
- Use `$derived` / `$effect` instead of `$:` labels
- Use `$props()` instead of `export let`, `$$props`, and `$$restProps`
- Use `onclick={...}` instead of `on:click={...}`
- Use `{#snippet ...}` / `{@render ...}` instead of `<slot>`, `$$slots`, and `<svelte:fragment>`
- Use `<DynamicComponent>` instead of `<svelte:component>` and `<Self>` instead of `<svelte:self>`
- Use `.svelte.ts` classes with `$state` fields instead of `svelte/store`
- Use `{@attach ...}` instead of `use:action`, and `clsx`-style arrays/objects in `class={[...]}` instead of `class:` directives

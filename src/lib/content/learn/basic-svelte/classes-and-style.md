---
title: Classes and Style Directives
description: Managing dynamic CSS classes, style directives, scoped & global styles, CSS custom properties, and nested <style> elements.
trackId: basic-svelte
level: beginner
readTime: 7 min read
---

# Classes and Style Directives

Svelte provides intuitive syntax for conditionally toggling CSS classes and applying dynamic inline styles without messy template string concatenation.

---

## 1. Class Shorthand and Directives

```svelte
<script lang="ts">
	let isActive = $state(false);
	let isError = $state(false);
	let theme = $state<'dark' | 'light'>('dark');
</script>

<!-- 1. class:name directive -->
<button class="btn" class:active={isActive} class:danger={isError}> Toggle Status </button>

<!-- 2. Object class syntax -->
<div class={{ active: isActive, error: isError, 'theme-dark': theme === 'dark' }}>Status Panel</div>
```

---

## 2. Style Directives (`style:property`)

Apply dynamic inline CSS styles directly to elements:

```svelte
<script lang="ts">
	let hue = $state(210);
	let size = $state(24);
</script>

<div
	style:background-color="hsl({hue}, 80%, 50%)"
	style:font-size="{size}px"
	style:padding="1rem"
	style:border-radius="8px"
>
	Dynamic Box
</div>
```

---

## 3. Scoped Styles

By default, all CSS inside a top-level `<style>` block is **strictly scoped** to the current component. Svelte generates a unique hash class (e.g. `.svelte-123xyz`) and attaches it to matching elements so styles never leak out.

- **Specificity**: Adding the scoping class increases selector specificity by `0-1-0`, so a scoped `p` selector takes precedence over a global `p` rule even if the global stylesheet loads later. When Svelte needs to insert the scoping class multiple times in a complex selector, subsequent occurrences use `:where(.svelte-123xyz)` so specificity is not inflated further.
- **Scoped `@keyframes`**: Any `@keyframes` defined inside `<style>` are also hashed to the component automatically:

```svelte
<p class="bouncy">Scoped animation</p>

<style>
	p {
		color: burlywood;
	}

	.bouncy {
		animation: bounce 10s;
	}

	/* Only accessible inside this component */
	@keyframes bounce {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-6px);
		}
	}
</style>
```

---

## 4. Global Styles (`:global(...)` & `:global { ... }`)

To opt specific selectors out of scoping (for styling `body`, third-party library DOM, or descendant components), use `:global(...)` or a `:global { ... }` block:

```svelte
<style>
	/* Single global selector */
	:global(body) {
		margin: 0;
	}

	/* Targets <strong> in child components inside a local <div> */
	div :global(strong) {
		color: goldenrod;
	}

	/* Local <p> with a programmatically added class */
	p:global(.big.red) {
		font-weight: 700;
	}

	/* Group multiple global rules, or scope them under a local parent */
	.card :global {
		p {
			line-height: 1.6;
		}
		a {
			text-decoration: underline;
		}
	}

	/* Global keyframes: prefix with -global- (stripped at compile time) */
	@keyframes -global-fade-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
</style>
```

---

## 5. CSS Custom Properties (`--prop`)

You can pass static or dynamic CSS custom properties directly onto child components, then consume them inside the child's `<style>` with `var(...)`:

```svelte
<!-- Parent.svelte -->
<Slider bind:value min={0} max={100} --track-color="black" --thumb-color="rgb({r} {g} {b})" />
```

```svelte
<!-- Slider.svelte -->
<style>
	.track {
		background: var(--track-color, #aaa);
	}

	.thumb {
		background: var(--thumb-color, blue);
	}
</style>
```

Under the hood, Svelte wraps the component in `<svelte-css-wrapper style="display: contents; --track-color: ...">` (or `<g style="...">` inside SVG). Keep two caveats in mind:

1. Custom properties must be passed **individually**—you cannot pass `--*` props via `{...spread}` attributes.
2. While `display: contents` avoids layout impact, the extra wrapper element **will** affect direct-child `>` CSS combinators targeting the component's root.

---

## 6. Nested `<style>` Elements

A component can have only **one top-level `<style>` tag**. If you place a `<style>` tag nested inside an HTML element or logic block (`{#if ...}`), Svelte emits it **as-is** into the DOM with **no scoping and no CSS preprocessing**:

```svelte
<div>
	<style>
		/* Inserted verbatim into the DOM — applies to ALL <div>s on the page */
		div {
			color: red;
		}
	</style>
</div>
```

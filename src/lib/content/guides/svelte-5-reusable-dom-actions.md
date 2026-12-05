---
title: 'Building Reusable DOM Behaviors in Svelte 5: Attachments & Actions'
description: 'Attach custom DOM behaviors with Svelte 5 {@attach} attachments and use:action directives. Learn reactive cleanup and element lifecycle management.'
category: 'Architecture'
level: 'advanced'
readTime: '6 min read'
---

Svelte provides **Attachments (`{@attach ...}`)** (introduced in Svelte 5.29) and **Actions (`use:action`)** to bind custom JavaScript behaviors directly to DOM nodes (such as click-outside detection, tooltips, canvas rendering, or focus traps).

---

## 1. Modern Svelte 5 Attachments (`{@attach ...}`)

Attachments run in an `$effect` when the element mounts (and re-run when reactive state read inside them changes), returning an optional cleanup function:

```svelte
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';

	let isOpen = $state(false);

	function clickOutside(onOutsideClick: () => void): Attachment<HTMLElement> {
		return (element) => {
			function handleClick(event: MouseEvent) {
				if (!element.contains(event.target as Node)) {
					onOutsideClick();
				}
			}

			document.addEventListener('click', handleClick, true);
			return () => document.removeEventListener('click', handleClick, true);
		};
	}
</script>

<button onclick={() => (isOpen = true)}>Open Modal</button>

{#if isOpen}
	<div class="modal" {@attach clickOutside(() => (isOpen = false))}>
		<h3>Modal Dialog</h3>
		<p>Click anywhere outside this box to dismiss.</p>
	</div>
{/if}
```

> [!TIP]
> Attachments also pass automatically into wrapper components when they spread `{...props}` onto an inner element — solving a major limitation of `use:action`.

---

## 2. Classic Actions (`use:action`) & `fromAction`

An action is a plain JavaScript function that receives a target DOM element and returns an optional cleanup destroy method:

```typescript
// src/lib/actions/clickOutside.ts
export function clickOutside(node: HTMLElement, onOutsideClick: () => void) {
	function handleClick(event: MouseEvent) {
		if (node && !node.contains(event.target as Node)) {
			onOutsideClick();
		}
	}

	document.addEventListener('click', handleClick, true);

	return {
		destroy() {
			document.removeEventListener('click', handleClick, true);
		}
	};
}
```

---

## 2. Using Actions in Components with use:

Attach the action to any HTML element using the `use:` directive:

```svelte
<script>
	import { clickOutside } from '#lib/actions/clickOutside';

	let isOpen = $state(false);
</script>

<button onclick={() => (isOpen = true)}>Open Modal</button>

{#if isOpen}
	<div class="modal" use:clickOutside={() => (isOpen = false)}>
		<h3>Modal Dialog</h3>
		<p>Click anywhere outside this box to dismiss.</p>
	</div>
{/if}
```

---

## 3. Reactive Actions with Signals

Actions can accept dynamic parameters. When parameters change, update action behavior cleanly:

```typescript
// src/lib/actions/tooltip.ts
export function tooltip(node: HTMLElement, text: string) {
	let tooltipEl: HTMLDivElement;

	function show() {
		tooltipEl = document.createElement('div');
		tooltipEl.className = 'tooltip-popup';
		tooltipEl.textContent = text;
		document.body.appendChild(tooltipEl);
	}

	function hide() {
		tooltipEl?.remove();
	}

	node.addEventListener('mouseenter', show);
	node.addEventListener('mouseleave', hide);

	return {
		update(newText: string) {
			text = newText;
			if (tooltipEl) tooltipEl.textContent = newText;
		},
		destroy() {
			hide();
			node.removeEventListener('mouseenter', show);
			node.removeEventListener('mouseleave', hide);
		}
	};
}
```

---

## Key Core Advantages

1. **Framework Agnostic DOM Access:** Perfect for integrating third-party libraries (Chart.js, Canvas, Mapbox).
2. **Encapsulated Lifecycle:** DOM listeners and event observers clean up automatically on element destruction.
3. **Reusable Directives:** Share UX behaviors across components without wrapping markup in extra `<div>` elements.

---
title: Attachments and Actions
description: Encapsulating custom DOM behaviors, event listeners, and third-party integrations with actions.
trackId: basic-svelte
level: intermediate
readTime: 6 min read
---

# Attachments and Actions

Svelte 5 (5.29+) introduces **Attachments (`{@attach ...}`)** as the modern, reactive way to bind custom DOM behaviors directly to HTML elements and components, alongside classic **Actions (`use:action`)**. Both encapsulate lifecycle logic like tooltips, canvas drawing, click-outside detection, and third-party integrations.

---

## 1. Modern Svelte 5 Attachments (`{@attach ...}`)

An **Attachment** runs inside an `$effect` when the element mounts (or when reactive state read inside it updates) and can return a cleanup function:

```svelte
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';

	let isOpen = $state(true);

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

{#if isOpen}
	<div class="dropdown-panel" {@attach clickOutside(() => (isOpen = false))}>
		<p>Click anywhere outside this box to dismiss it.</p>
	</div>
{/if}
```

> [!TIP]
> Unlike `use:action`, `{@attach ...}` works natively on **both** HTML elements and wrapper components (forwarded automatically via `{...props}`), and supports conditional falsy expressions like `{@attach enabled && tooltip(text)}`.

---

## 2. Converting Legacy Actions (`fromAction`)

If you are migrating existing Svelte actions (`Action` from `svelte/action`) or integrating a library that only exports actions, convert them using `fromAction` from `svelte/attachments`:

```svelte
<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { legacyTooltip } from '#lib/actions/tooltip';

	let text = $state('Save changes');
</script>

<button {@attach fromAction(legacyTooltip, () => text)}>Save</button>
```

---

## 3. Classic DOM Actions (`use:action`)

Actions remain supported for non-reactive element setup via `Action` from `svelte/action`:

```ts
// src/lib/actions/clickOutside.ts
import type { Action } from 'svelte/action';

export const clickOutside: Action<HTMLElement, () => void> = (node, onOutsideClick) => {
	function handleClick(event: MouseEvent) {
		if (node && !node.contains(event.target as Node)) {
			onOutsideClick?.();
		}
	}

	document.addEventListener('click', handleClick, true);

	return {
		update(newCallback) {
			onOutsideClick = newCallback;
		},
		destroy() {
			document.removeEventListener('click', handleClick, true);
		}
	};
};
```

```svelte
<div class="dropdown-panel" use:clickOutside={() => (isOpen = false)}>
	<p>Dismissible panel</p>
</div>
```

> [!TIP]
> For new Svelte 5 code, prefer `{@attach ...}` so reactive parameters automatically re-sync and wrapper components forward behaviors seamlessly.

---
title: 'Testing Svelte 5 & SvelteKit: Vitest, Runes & Playwright E2E'
description: 'Write fast unit tests for Svelte 5 runes with $effect.root, component tests with vitest-browser-svelte, server loader/action tests, and Playwright E2E suites.'
category: 'Deployment & Tooling'
level: 'intermediate'
readTime: '12 min read'
date: '2026-12-09'
---

Modern Svelte 5 and SvelteKit testing splits cleanly into three layers: **rune/unit tests** with Vitest, **real-browser component tests** with `vitest-browser-svelte`, and **full-stack E2E tests** with Playwright.

## 1. Testing Strategy Overview

| Layer                        | Tool                                          | What It Verifies                                                              | Speed        |
| :--------------------------- | :-------------------------------------------- | :---------------------------------------------------------------------------- | :----------- |
| **Rune & Server Unit Tests** | Vitest (`*.svelte.test.ts` / `*.test.ts`)     | `.svelte.ts` state classes, `$derived` logic, `+page.server.ts` loads/actions | Milliseconds |
| **Component Tests**          | Vitest Browser Mode + `vitest-browser-svelte` | Props, snippets, events, CSS/DOM behavior in a real browser                   | Fast         |
| **End-to-End (E2E)**         | Playwright                                    | Routing, hydration, Form Actions, cookies/auth, redirects                     | Seconds      |

---

## 2. Unit Testing `.svelte.ts` Runes (`$effect.root`)

Runes like `$state` and `$derived` work inside `.svelte.ts` files, and `$effect` requires an active reactive root. Use `$effect.root()` plus `flushSync()` from `'svelte'` inside `*.svelte.test.ts` files:

```ts
// src/lib/counter.svelte.test.ts
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';

class CounterStore {
	count = $state(0);
	doubled = $derived(this.count * 2);

	increment() {
		this.count += 1;
	}
}

describe('CounterStore', () => {
	it('updates derived values synchronously when flushed', () => {
		const cleanup = $effect.root(() => {
			const store = new CounterStore();
			expect(store.doubled).toBe(0);

			store.increment();
			flushSync();
			expect(store.count).toBe(1);
			expect(store.doubled).toBe(2);
		});

		cleanup();
	});
});
```

---

## 3. Component Testing with `vitest-browser-svelte`

Instead of JSDOM approximations, run Svelte 5 components in real Chromium via Vitest Browser Mode (`vitest-browser-svelte`):

```ts
// src/lib/components/CounterButton.svelte.test.ts
import { render } from 'vitest-browser-svelte';
import { page } from '@vitest/browser/context';
import { describe, expect, it } from 'vitest';
import CounterButton from './CounterButton.svelte';

describe('CounterButton', () => {
	it('increments on click', async () => {
		render(CounterButton, { initial: 5 });

		const button = page.getByRole('button', { name: /count: 5/i });
		await expect.element(button).toBeVisible();

		await button.click();
		await expect.element(page.getByRole('button', { name: /count: 6/i })).toBeVisible();
	});
});
```

---

## 4. Testing `+page.server.ts` Loaders & Form Actions

Server load functions and Form Actions are plain async TypeScript functions, so you can unit-test validation, error responses (`fail()`), and database calls directly without booting a browser:

```ts
// src/routes/login/page.server.test.ts
import { describe, expect, it } from 'vitest';
import { actions } from './+page.server';

describe('login action', () => {
	it('returns 400 fail() on missing email', async () => {
		const formData = new FormData();
		formData.set('password', 'secret123');

		const request = new Request('http://localhost/login', {
			method: 'POST',
			body: formData
		});

		const result = await actions.default({
			request,
			cookies: { set: () => {}, get: () => undefined, delete: () => {} }
		} as never);

		expect(result).toMatchObject({ status: 400 });
	});
});
```

---

## 5. End-to-End Testing with Playwright

Playwright tests the built production app (`vite build && vite preview`) end-to-end—catching hydration mismatches, broken links, cookie flags, and redirect flows:

```ts
// tests/auth.spec.ts
import { expect, test } from '@playwright/test';

test('navigates curriculum and toggles theme without console errors', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));

	await page.goto('/learn');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

	await page
		.getByRole('link', { name: /introduction/i })
		.first()
		.click();
	await expect(page).toHaveURL(/\/learn\/basic-svelte\/introduction/);
	expect(errors).toEqual([]);
});
```

> [!TIP]
> Always wait for SvelteKit hydration (or assert visible interactive state) before triggering client-side events in Playwright so tests don't race against initial SSR HTML.

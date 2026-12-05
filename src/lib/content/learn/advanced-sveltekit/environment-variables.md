---
title: Environment Variables and Security
description: Declare typed public and private environment variables in src/env.ts and import them via $app/env/private and $app/env/public.
trackId: advanced-sveltekit
level: intermediate
readTime: 5 min read
---

# Environment Variables and Security

In SvelteKit 3, environment variables are declared explicitly in `src/env.ts` using `defineEnvVars` and exposed through two guarded modules (`$app/env/private` and `$app/env/public`) to prevent secret leaks and enable compile-time dead-code elimination. _(The legacy `$env/*` modules from SvelteKit 2 are deprecated.)_

---

## 1. Declaring Variables in `src/env.ts`

Define private secrets (default) and safe browser-exposed variables (`public: true`), optionally with schema validation or `static: true` build-time inlining:

```ts
// src/env.ts
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	STRIPE_SECRET_KEY: {}, // Private by default (Server Only)
	ANALYTICS_ID: {
		public: true, // Safe for browser + SSR
		static: true // Inlined at build time for dead-code elimination
	}
});
```

| Module             | Access              | Configuration      | Use Case                                                |
| :----------------- | :------------------ | :----------------- | :------------------------------------------------------ |
| `$app/env/private` | **Server Only**     | `{}` (default)     | Database URLs, Stripe secret keys, OAuth secrets.       |
| `$app/env/public`  | **Client & Server** | `{ public: true }` | Analytics tracking IDs, public API URLs, feature flags. |

---

## 2. Server-Only Secrets (`$app/env/private`)

Private variables imported from `$app/env/private` are guaranteed never to reach client-side bundles:

```ts
// src/lib/server/stripe.ts
import { STRIPE_SECRET_KEY } from '$app/env/private';
import Stripe from 'stripe';

export const stripe = new Stripe(STRIPE_SECRET_KEY);
```

> [!CAUTION]
> If you accidentally import from `$app/env/private` inside client code (`+page.svelte` or `+page.ts`), SvelteKit will halt the build with an error to prevent exposing secrets in the client bundle.

---

## 3. Public Variables (`$app/env/public`)

Variables marked `public: true` in `src/env.ts` can be imported safely in components (or referenced in `src/app.html` via `%sveltekit.env.NAME%`):

```ts
// src/routes/+layout.svelte
import { ANALYTICS_ID } from '$app/env/public';
```

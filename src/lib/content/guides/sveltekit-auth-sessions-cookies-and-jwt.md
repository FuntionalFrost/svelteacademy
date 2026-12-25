---
title: 'Authentication in SvelteKit: Cookies, Sessions, JWTs & OAuth'
description: 'Build production authentication in SvelteKit with secure cookies, stateful DB/KV sessions, stateless JWTs (jose), hooks.server.ts middleware, RBAC, and OAuth 2.0.'
category: 'Full-Stack & Security'
level: 'advanced'
readTime: '14 min read'
---

SvelteKit gives you the exact primitives needed for secure authentication—`cookies`, `hooks.server.ts`, `event.locals`, Form Actions, and `$app/server` Remote Functions—without forcing a specific auth vendor.

## 1. Secure Cookies Deep Dive

Never store sensitive user data in `localStorage` where XSS scripts can read it. Always use **`HttpOnly` cookies** managed on the server:

```ts
// Setting a hardened session cookie
cookies.set('__Host-session', token, {
	path: '/', // Required for __Host- prefix
	httpOnly: true, // Invisible to document.cookie
	secure: true, // HTTPS only (SvelteKit auto-relaxes on localhost dev)
	sameSite: 'lax', // Protects against CSRF while allowing top-level nav
	maxAge: 60 * 60 * 24 * 30 // 30 days
});

// Deleting on sign-out (must match path!)
cookies.delete('__Host-session', { path: '/' });
```

- **`__Host-` prefix**: Guarantees the cookie is `Secure`, has `Path=/`, and has no `Domain` attribute (preventing subdomain cookie injection).
- **Cookie size limit**: Browsers cap cookies at ~4 KB. Store an opaque random token (or compact JWT) in the cookie and keep full user/role data in your database or `event.locals`.

---

## 2. Stateful Sessions vs. Stateless JWTs

| Pattern                      | How It Works                                                                                      | Pros                                                | Cons                                                                        |
| :--------------------------- | :------------------------------------------------------------------------------------------------ | :-------------------------------------------------- | :-------------------------------------------------------------------------- |
| **Stateful DB / KV Session** | Cookie holds a 256-bit random token; server hashes it (`SHA-256`) and looks up the session row    | Instant revocation, sliding expiration, tiny cookie | Requires a DB/KV read per authenticated request                             |
| **Stateless JWT (`jose`)**   | Cookie holds a signed JWT (`HS256` / `EdDSA`); server verifies signature with a secret/public key | Zero DB lookup on read; easy microservice sharing   | Cannot revoke before `exp` without a blocklist or short TTL + refresh token |

### Stateful Session Token Pattern (Recommended for Most Apps)

Store a `SHA-256` hash of the session token in your database (just like a password) so a read-only DB leak cannot hijack active sessions:

```ts
// src/lib/server/auth.ts
import { sha256 } from '@oslojs/crypto/sha2';
import { encodeBase32LowerCaseNoPadding, encodeHexLowerCase } from '@oslojs/encoding';

export function generateSessionToken(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(20));
	return encodeBase32LowerCaseNoPadding(bytes);
}

export function hashSessionToken(token: string): string {
	return encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
}
```

### Stateless JWT Pattern (`jose`) for Edge & Microservices

When you need verifiable claims across services without hitting a central database, sign short-lived JWTs with `jose` (works in Node, Bun, and Cloudflare Workers):

```ts
// src/lib/server/jwt.ts
import { SignJWT, jwtVerify } from 'jose';
import { JWT_SECRET } from '$app/env/static/private';

const secret = new TextEncoder().encode(JWT_SECRET);

export async function signAccessToken(payload: { sub: string; role: string }) {
	return new SignJWT(payload)
		.setProtectedHeader({ alg: 'HS256' })
		.setIssuedAt()
		.setExpirationTime('15m')
		.sign(secret);
}

export async function verifyAccessToken(token: string) {
	const { payload } = await jwtVerify(token, secret);
	return payload as { sub: string; role: string };
}
```

Pair short-lived access JWTs (`15m`) with a database-backed **refresh token** cookie so you keep both fast verification and revocable sessions.

---

## 3. Typing `App.Locals` & Populating `hooks.server.ts`

Declare `user` and `session` on `App.Locals` in `src/app.d.ts`:

```ts
// src/app.d.ts
declare global {
	namespace App {
		interface Locals {
			user: { id: string; email: string; role: 'user' | 'admin' } | null;
			session: { id: string; expiresAt: Date } | null;
		}
	}
}
export {};
```

Validate the cookie once per request in `src/hooks.server.ts` and implement **sliding expiration** when a session is past its halfway mark:

```ts
// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';
import { validateSessionToken } from '#lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get('__Host-session');
	if (!token) {
		event.locals.user = null;
		event.locals.session = null;
		return resolve(event);
	}

	const { session, user } = await validateSessionToken(token);
	if (session) {
		event.cookies.set('__Host-session', token, {
			path: '/',
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			expires: session.expiresAt
		});
	} else {
		event.cookies.delete('__Host-session', { path: '/' });
	}

	event.locals.session = session;
	event.locals.user = user;
	return resolve(event);
};
```

---

## 4. Guarding Routes, Actions & Remote Functions

> [!IMPORTANT]
> Never rely solely on a `+layout.server.ts` guard to protect child `+page.server.ts` loads or Form Actions—SvelteKit runs layout and page `load` functions **in parallel**. Always check `locals.user` directly inside sensitive `load` functions, `actions`, `+server.ts` handlers, and Remote Functions.

```ts
// src/routes/admin/+page.server.ts
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/login');
	if (locals.user.role !== 'admin') error(403, 'Forbidden');

	return { user: locals.user };
};

export const actions: Actions = {
	deleteUser: async ({ locals, request }) => {
		if (!locals.user || locals.user.role !== 'admin') error(403, 'Forbidden');
		// Perform privileged mutation...
	}
};
```

You can also use `getRequestEvent()` from `$app/server` inside shared auth helpers (and inside Remote Functions, which must always run their own auth check).

### Protecting Multiple Routes (`event.route.id`)

To guard private routes centrally in `src/hooks.server.ts`, match against **`event.route.id`** rather than `event.url.pathname`:

```ts
// src/hooks.server.ts
import { redirect, type Handle } from '@sveltejs/kit';

const PUBLIC_ROUTES = new Set(['/', '/login', '/signup']);

export const handle: Handle = async ({ event, resolve }) => {
	// ...populate event.locals.user from session cookie...

	if (!event.locals.user && !PUBLIC_ROUTES.has(event.route.id ?? '')) {
		redirect(303, '/login');
	}

	return resolve(event);
};
```

Always prefer `event.route.id` over string checks like `event.url.pathname.startsWith('/admin')`, which can be bypassed by URL-encoded paths such as `/%61dmin`. Note also that prerendered pages and static assets do not invoke `handle`.

---

## 5. Password Hashing, OAuth 2.0 & Ecosystem Libraries

- **Password Hashing**: Use **Argon2id** (`@node-rs/argon2`) on Node/Bun, or Web Crypto **PBKDF2 / scrypt** when deploying to Cloudflare Workers where native Node addons are unavailable.
- **OAuth 2.0 / PKCE**: Store a short-lived `oauth_state` (and `code_verifier` for PKCE) in an `HttpOnly` cookie before redirecting to GitHub/Google, then verify both on `/auth/callback/+server.ts`.
- **Recommended Libraries**:
  - **[Arctic](https://arcticjs.dev/) + [Oslo](https://oslojs.dev/)**: Lightweight, zero-magic building blocks (Lucia author's recommended pattern) that work across Node, Bun, and Cloudflare Workers.
  - **[Better Auth](https://www.better-auth.com/)**: Batteries-included TypeScript auth framework with a native SvelteKit handler, OAuth, 2FA, organizations, and Drizzle/Prisma adapters.

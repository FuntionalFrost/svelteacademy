---
title: 'Databases & Object Storage in SvelteKit: Postgres, Neon, SQLite, Turso, D1 & R2'
description: 'Choose and integrate SQL databases and object storage across Node, Bun, Serverless, and Cloudflare Workers using Drizzle ORM, Neon, LibSQL/Turso, D1, and R2.'
category: 'Full-Stack & Data'
level: 'intermediate'
readTime: '14 min read'
---

SvelteKit runs anywhere—from long-lived Node/Bun servers to stateless serverless functions and Cloudflare Workers. Your database driver must match your runtime's connection model: **TCP pools** for persistent servers, or **HTTP/WebSocket/binding drivers** for edge and serverless environments.

## 1. Storage Decision Matrix

| Technology                                   | Type                | Best Runtimes                                   | Key Advantage                                             |
| :------------------------------------------- | :------------------ | :---------------------------------------------- | :-------------------------------------------------------- |
| **PostgreSQL (`postgres` / `pg`)**           | Relational (TCP)    | `adapter-node`, `adapter-bun`                   | Full Postgres ecosystem, low-latency persistent pool      |
| **Neon (`@neondatabase/serverless`)**        | Serverless Postgres | Vercel, Netlify, Cloudflare Workers             | HTTP/WebSocket driver; zero TCP cold-start exhaustion     |
| **SQLite (`better-sqlite3` / `bun:sqlite`)** | Embedded SQL        | `adapter-node`, `adapter-bun` (single instance) | Zero network hop, sub-millisecond reads, WAL mode         |
| **LibSQL / Turso (`@libsql/client`)**        | Distributed SQLite  | All (Node, Bun, Edge, Serverless)               | HTTP-based SQLite with edge replicas & embedded sync      |
| **Cloudflare D1**                            | Edge SQLite         | `adapter-cloudflare`                            | Zero-config `env.DB` binding inside Workers               |
| **Cloudflare R2 / S3**                       | Object Storage      | All (R2 binding on CF, S3 SDK elsewhere)        | Zero egress fees (R2), streaming uploads & presigned URLs |

---

## 2. PostgreSQL & Neon (TCP vs. Serverless HTTP)

### Long-Lived Servers (`adapter-node` / `adapter-bun`)

On persistent servers, reuse a single connection pool in `src/lib/server/db.ts` (never imported in client code):

```ts
// src/lib/server/db.ts
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { DATABASE_URL } from '$app/env/static/private';
import * as schema from './schema';

const client = postgres(DATABASE_URL, { max: 10 });
export const db = drizzle(client, { schema });
```

### Serverless & Edge (`@neondatabase/serverless`)

In Vercel Functions, Netlify Edge, or Cloudflare Workers, TCP sockets cannot safely outlive a request. Use Neon's HTTP driver per request or via `$app/env/dynamic/private`:

```ts
// src/lib/server/db.ts
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { env } from '$app/env/dynamic/private';
import * as schema from './schema';

export function getDb() {
	const sql = neon(env.DATABASE_URL);
	return drizzle(sql, { schema });
}
```

---

## 3. SQLite, LibSQL & Turso

### Local SQLite on Node or Bun

For single-server deployments with a persistent volume (e.g. Docker volume on `/data/app.db`), enable **WAL mode** for concurrent reads:

```ts
// src/lib/server/sqlite.ts (Bun runtime)
import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';

const sqlite = new Database('/data/app.db');
sqlite.exec('PRAGMA journal_mode = WAL;');

export const db = drizzle(sqlite);
```

### LibSQL / Turso (Edge & Multi-Region)

Turso speaks HTTP/WebSockets via `@libsql/client/web`, making it compatible with Cloudflare Workers, Vercel, and Node alike:

```ts
// src/lib/server/turso.ts
import { createClient } from '@libsql/client/web';
import { drizzle } from 'drizzle-orm/libsql';
import { env } from '$app/env/dynamic/private';

export function getTursoDb() {
	const client = createClient({
		url: env.TURSO_DATABASE_URL,
		authToken: env.TURSO_AUTH_TOKEN
	});
	return drizzle(client);
}
```

---

## 4. Cloudflare D1 (Edge SQLite Binding)

With `@sveltejs/adapter-cloudflare` and a `d1_databases` binding named `DB` in `wrangler.jsonc`, you can query D1 directly via `cloudflare:workers` or `event.platform.env`:

```ts
// src/routes/posts/+page.server.ts
import { env } from 'cloudflare:workers';
import { drizzle } from 'drizzle-orm/d1';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	// Raw D1 prepared statement
	const { results } = await env.DB.prepare(
		'SELECT id, title, created_at FROM posts ORDER BY created_at DESC LIMIT 20'
	).all();

	return { posts: results };
};
```

> [!TIP]
> You can also wrap `env.DB` with `drizzle(env.DB)` to share the same Drizzle schema and type-safe queries across local SQLite, Turso, and Cloudflare D1.

---

## 5. Object Storage: Cloudflare R2 & S3

Never store user uploads (avatars, PDFs, videos) on an ephemeral container filesystem or inside your database. Stream them directly to **Cloudflare R2** or **S3-compatible** object storage.

### Uploading & Serving Files with R2 (`+server.ts`)

```ts
// src/routes/api/files/[key]/+server.ts
import { env } from 'cloudflare:workers';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request, locals }) => {
	if (!locals.user) error(401, 'Unauthorized');

	const contentType = request.headers.get('content-type') || 'application/octet-stream';
	await env.UPLOADS.put(params.key, request.body, {
		httpMetadata: { contentType }
	});

	return json({ key: params.key }, { status: 201 });
};

export const GET: RequestHandler = async ({ params }) => {
	const object = await env.UPLOADS.get(params.key);
	if (!object) error(404, 'File not found');

	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set('etag', object.httpEtag);
	headers.set('cache-control', 'public, max-age=3600');

	return new Response(object.body, { headers });
};
```

For large files on Node/Vercel/Cloudflare, generate **short-lived presigned PUT URLs** using `@aws-sdk/s3-request-presigner` (works with both AWS S3 and R2's S3 API) so browsers upload straight to object storage without buffering through your SvelteKit server.

---

## 6. Wiring Storage into Form Actions & Remote Functions

Keep all database queries in `src/lib/server/` modules and call them from `+page.server.ts` actions or SvelteKit 3 `$app/server` Remote Functions:

```ts
// src/routes/notes/notes.remote.ts
import * as v from 'valibot';
import { query, command, getRequestEvent } from '$app/server';
import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/db';

export const listNotes = query(async () => {
	const { locals } = getRequestEvent();
	if (!locals.user) error(401, 'Unauthorized');

	const db = getDb();
	return db.query.notes.findMany({
		where: (notes, { eq }) => eq(notes.userId, locals.user!.id)
	});
});

export const createNote = command(v.object({ title: v.string() }), async ({ title }) => {
	const { locals } = getRequestEvent();
	if (!locals.user) error(401, 'Unauthorized');

	const db = getDb();
	await db.insert(notes).values({ title, userId: locals.user.id });
	await listNotes().refresh();
});
```

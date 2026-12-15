---
title: 'Real-Time SvelteKit: SSE, WebSockets, Webhooks & Communication Protocols'
description: 'Choose the right communication protocol in SvelteKit—REST, Remote Functions (RPC), Server-Sent Events (SSE), WebSockets, and Webhooks—with full Svelte 5 & server examples.'
category: 'Full-Stack & Data'
level: 'advanced'
readTime: '13 min read'
---

SvelteKit supports multiple client-server communication patterns out of the box. Choosing the right protocol depends on directionality (one-way vs. bidirectional) and your deployment runtime (serverless/edge vs. long-lived Node/Bun servers).

## 1. Communication Protocol Matrix

| Protocol                     | Direction       | SvelteKit Mechanism                                                | Edge / Serverless Safe?             | Best Use Case                                    |
| :--------------------------- | :-------------- | :----------------------------------------------------------------- | :---------------------------------- | :----------------------------------------------- |
| **Form Actions**             | Client → Server | `+page.server.ts` `actions`                                        | Yes                                 | Progressive-enhancement mutations & validation   |
| **Remote Functions (RPC)**   | Client ↔ Server | `$app/server` (`query`, `command`, `form`)                         | Yes                                 | Type-safe component-level RPC calls              |
| **REST / JSON API**          | Client ↔ Server | `+server.ts` (`GET`, `POST`, etc.)                                 | Yes                                 | Public APIs, mobile clients, file uploads        |
| **Server-Sent Events (SSE)** | Server → Client | `+server.ts` `ReadableStream` (`text/event-stream`)                | Yes (within request timeout)        | Live feeds, AI token streaming, job progress     |
| **WebSockets**               | Bidirectional   | `adapter-bun`, `adapter-node` custom server, or CF Durable Objects | Only on Bun/Node or Durable Objects | Chat, multiplayer cursors, collaborative editing |
| **Webhooks**                 | Server → Server | `+server.ts` `POST` + HMAC signature check                         | Yes                                 | Stripe billing events, GitHub/CI triggers        |

---

## 2. Server-Sent Events (SSE) in `+server.ts`

SSE uses standard HTTP (`Content-Type: text/event-stream`), reconnects automatically in browsers via `EventSource`, and works everywhere—including Node, Bun, Vercel, and Cloudflare Workers.

### Server Stream Endpoint

```ts
// src/routes/api/events/+server.ts
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ request }) => {
	const encoder = new TextEncoder();

	const stream = new ReadableStream({
		start(controller) {
			const send = (event: string, data: unknown, id?: string) => {
				const lines = [
					id ? `id: ${id}` : null,
					`event: ${event}`,
					`data: ${JSON.stringify(data)}`,
					'',
					''
				].filter((line) => line !== null);
				controller.enqueue(encoder.encode(lines.join('\n')));
			};

			send('connected', { ok: true });

			const timer = setInterval(() => {
				send('heartbeat', { ts: Date.now() }, String(Date.now()));
			}, 15_000);

			// Clean up when the client disconnects
			request.signal.addEventListener('abort', () => {
				clearInterval(timer);
				controller.close();
			});
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			Connection: 'keep-alive'
		}
	});
};
```

### Consuming SSE with Svelte 5 Runes

```svelte
<script lang="ts">
	let lastHeartbeat = $state<number | null>(null);
	let status = $state<'connecting' | 'open' | 'closed'>('connecting');

	$effect(() => {
		const es = new EventSource('/api/events');

		es.addEventListener('connected', () => {
			status = 'open';
		});

		es.addEventListener('heartbeat', (event) => {
			const payload = JSON.parse(event.data) as { ts: number };
			lastHeartbeat = payload.ts;
		});

		es.onerror = () => {
			status = 'closed';
		};

		return () => es.close();
	});
</script>

<p>
	Stream: {status}
	{#if lastHeartbeat}— last ping {lastHeartbeat}{/if}
</p>
```

> [!TIP]
> For **POST-based AI token streaming** (where `EventSource` cannot send a JSON body), return a `ReadableStream` from `POST` in `+server.ts` and read `response.body.pipeThrough(new TextDecoderStream())` on the client.

---

## 3. WebSockets in SvelteKit

Because serverless functions are short-lived, WebSockets require either a stateful server (`adapter-bun` or `adapter-node`) or **Cloudflare Durable Objects**.

### Option A: `adapter-bun` Native WebSockets (`Bun.serve`)

`adapter-bun` exposes `event.platform?.server` and runs natively on `Bun.serve`. For custom WebSocket upgrade handling, pair a small Bun entrypoint with SvelteKit's built server or upgrade requests on a dedicated route.

### Option B: `adapter-node` Custom Server (`build/handler.js` + `ws`)

Build SvelteKit with `@sveltejs/adapter-node`, then mount `./build/handler.js` alongside a `ws` `WebSocketServer`:

```ts
// server.js
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { handler } from './build/handler.js';

const server = http.createServer(handler);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
	if (request.url === '/ws') {
		wss.handleUpgrade(request, socket, head, (ws) => {
			wss.emit('connection', ws, request);
		});
	} else {
		socket.destroy();
	}
});

wss.on('connection', (ws) => {
	ws.send(JSON.stringify({ type: 'welcome' }));
	ws.on('message', (msg) => {
		for (const client of wss.clients) {
			if (client.readyState === 1) client.send(msg.toString());
		}
	});
});

server.listen(process.env.PORT || 3000);
```

### Option C: Cloudflare Workers + Durable Objects

On `@sveltejs/adapter-cloudflare`, forward `Upgrade: websocket` requests inside `+server.ts` directly to a **Durable Object** stub via `env.CHAT_ROOM.get(id).fetch(request)`. Durable Objects maintain WebSocket hibernation at the edge without keeping a Node container running.

### Reactive Svelte 5 WebSocket Store

```ts
// src/lib/realtime.svelte.ts
export class LiveSocket {
	messages = $state<string[]>([]);
	connected = $state(false);
	#ws: WebSocket | null = null;

	connect(url: string) {
		this.#ws = new WebSocket(url);
		this.#ws.onopen = () => (this.connected = true);
		this.#ws.onclose = () => (this.connected = false);
		this.#ws.onmessage = (event) => {
			this.messages.push(String(event.data));
		};
	}

	send(payload: unknown) {
		if (this.#ws?.readyState === WebSocket.OPEN) {
			this.#ws.send(JSON.stringify(payload));
		}
	}

	disconnect() {
		this.#ws?.close();
		this.#ws = null;
	}
}
```

---

## 4. Webhooks & Signature Verification

When receiving third-party webhooks (Stripe, GitHub, Resend), always read the **raw text body** (`await request.text()`) before parsing JSON so HMAC signature verification matches the exact wire bytes:

```ts
// src/routes/api/webhooks/stripe/+server.ts
import { error, json } from '@sveltejs/kit';
import { WEBHOOK_SECRET } from '$app/env/static/private';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const rawBody = await request.text();
	const signature = request.headers.get('stripe-signature');
	if (!signature) error(400, 'Missing signature');

	// Verify HMAC using Web Crypto or provider SDK against rawBody + WEBHOOK_SECRET
	const event = JSON.parse(rawBody);
	return json({ received: true, type: event.type });
};
```

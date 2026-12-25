---
title: 'Svelte CLI (sv) & Official AI Tooling: MCP, Skills & Subagents'
description: 'Scaffold, extend, check, and migrate apps with sv create, sv add, sv check, and sv migrate, and configure the official Svelte MCP server, AGENTS.md, skills, and subagents.'
category: 'Deployment & Tooling'
level: 'intermediate'
readTime: '11 min read'
date: '2026-12-25'
---

The **`sv`** CLI is Svelte's official toolkit for creating, extending, checking, and upgrading Svelte 5 and SvelteKit 3 projects—and it also bootstraps official AI coding tools in one command.

## 1. The Svelte CLI (`sv`)

### `sv create` — Scaffold Projects

```sh
# Interactive wizard
npx sv create my-app

# Non-interactive minimal TypeScript app with add-ons
npx sv create --template minimal --types ts --add eslint prettier tailwindcss --install pnpm my-app

# Import directly from a Svelte Playground URL
npx sv create --from-playground="https://svelte.dev/playground/hello-world"
```

Templates include `minimal`, `demo`, `library` (configured with `svelte-package`), and `addon` (for building community `sv` add-ons with `sv-utils`).

### `sv add` — Official & Community Add-Ons

Apply pre-vetted official integrations to any existing Svelte or SvelteKit project (automatically runs your repo's `format` / `fmt` script afterward):

```sh
npx sv add tailwindcss eslint prettier vitest playwright drizzle better-auth
```

**Official add-ons:** `ai-tools`, `better-auth`, `devtools`, `drizzle`, `enhanced-img`, `eslint`, `mdsvex`, `paraglide`, `playwright`, `prettier`, `storybook`, `sveltekit-adapter`, `tailwindcss`, and `vitest`.

Community add-ons are npm packages tagged with `sv-add` (e.g., `npx sv add '@org/addon'`).

### `sv check` — Diagnostics in CI

`sv check` wraps your project's local `svelte-check` binary (ignoring global installs) to catch TypeScript errors, unused CSS, and accessibility warnings:

```sh
npx sv check
```

### `sv migrate` — Task-Based Upgrades

Modern upgrades use task-based migrations so you can review and commit one focused change at a time (search for `@migration-task` comments afterward):

```sh
npx sv migrate sveltekit-3
npx sv migrate typescript-7
npx sv migrate class
npx sv migrate const
```

Key migrations include `sveltekit-3` (migrating config to `vite.config.*`, `$app/env`, `$app/state`, `src/params.ts`), `app-state`, `class` (converting `class:` directives to `class={[...]}`), `const` (converting `{@const}` to `{const ...}`), `typescript-7`, and `package-4` (plus legacy `svelte-5`, `svelte-4`, `sveltekit-2`).

---

## 2. Official Svelte AI Tooling

Run `npx sv add ai-tools` (or configure manually) to equip AI coding assistants with four complementary layers maintained by the Svelte team:

1. **Instructions (`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`)**: Short project-root instructions telling agents when to look up docs and run static analysis before returning Svelte code.
2. **Svelte MCP Server**: Connects your editor or agent to live Svelte 5 & SvelteKit documentation and static analysis—either locally (`npx @sveltejs/mcp`) or remotely (`https://mcp.svelte.dev/mcp`). Core tools:
   - `list-sections` & `get-documentation`: Discover and fetch up-to-date Svelte 5 / SvelteKit 3 docs.
   - `svelte-autofixer`: Statically analyzes `.svelte` and `.svelte.ts` code and returns fixes for common rune/legacy mistakes.
   - `playground-link`: Generates a shareable Svelte Playground URL for standalone snippets.
3. **Skills**: On-demand instruction bundles (`npx skills add sveltejs/ai-tools --skill svelte-code-writer`):
   - `svelte-code-writer`: Enforces `@sveltejs/mcp` doc lookups and `svelte-autofixer` checks.
   - `svelte-core-bestpractices`: Teaches modern Svelte 5 reactivity, styling, and library patterns.
   - `svelte-mcp-feedback` (opt-in): Helps report autofixer gaps to `sveltejs/ai-tools`.
4. **Subagents & Plugins**: Dedicated `svelte-file-editor` subagent workflows plus official plugins for **Claude Code**, **Codex CLI**, **GitHub Copilot CLI**, **Cursor**, **OpenCode** (`@sveltejs/opencode`), and **Pi** (`@sveltejs/pi`).

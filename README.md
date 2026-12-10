<div align="center">

# ⚡ SvelteAcademy

> **Code without the complexity.** Deep dives into Svelte 5 Runes, SvelteKit architecture, and framework comparisons brought down to earth.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-svelteacademy.pages.dev-0051C3?style=flat&logo=cloudflarepages&logoColor=white)](https://svelteacademy.pages.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Svelte](https://img.shields.io/badge/Svelte-5.0+-ff3e00.svg?logo=svelte)](https://svelte.dev)
[![SvelteKit](https://img.shields.io/badge/SvelteKit-3.4+-orange.svg?logo=svelte)](https://kit.svelte.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8.svg?logo=tailwindcss)](https://tailwindcss.com)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[🌐 Live Platform](https://svelteacademy.pages.dev) • [🎓 Interactive Curriculum](https://svelteacademy.pages.dev/learn) • [🧪 Signal Sandbox](https://svelteacademy.pages.dev/playground) • [📋 Runes Cheatsheet](https://svelteacademy.pages.dev/cheatsheet) • [📑 Architecture Guides](https://svelteacademy.pages.dev/guides) • [Yaxa UI](https://yaxa.vercel.app)

</div>

---

## 📖 Overview

**SvelteAcademy** is an open-source educational platform, interactive signal inspector, and architectural reference hub designed for the modern Svelte 5 and SvelteKit ecosystem.

### ✨ Key Features

- **⚡ Svelte 5 Runes Native:** Fine-grained reactivity powered by `$state`, `$derived`, `$derived.by`, `$effect`, `$effect.pre`, `$props`, `$bindable`, and `untrack()`.
- **🎓 36-Lesson Interactive Curriculum:** 4 structured tracks (Basic Svelte, Advanced Svelte, Basic SvelteKit, Advanced SvelteKit) featuring embedded micro-simulators and persistent mastery tracking.
- **🎨 Built With & Powered By Yaxa UI:** High-performance Svelte 5 UI primitives, zero-WASM syntax tokenization, and pre-bundled design system from [Yaxa UI](https://yaxa.vercel.app) (`yaxa-svelte` v2.16.0).
- **🔍 Universal ⌘K Command Palette:** Keyboard-first instant search modal (`Cmd+K` / `Ctrl+K`) that searches runes, architectural guides, and platform tools.
- **🧪 Interactive Signal Sandbox:** Live `/playground` route featuring interactive state mutations, derived signal trees, and class-based reactive service visualizers.
- **📑 30 In-Depth Guides:** Production architecture walkthroughs, React 19 vs Svelte 5 benchmarks, form action patterns, auth, storage, real-time protocols, testing, and deployment guides.
- **📋 Deep-Linked Runes Cheatsheet:** Searchable syntax reference with copyable anchors (`#state`, `#derived`, `#effect`).
- **⚡ Zero-WASM Code Highlighting & Copy:** Fast, compile-time syntax tokenization matching Yaxa UI with floating copy buttons.
- **📜 Sticky Table of Contents:** `IntersectionObserver`-driven reading companion that tracks headings in real-time.
- **📊 Scroll Reading Progress:** Viewport-aware progress indicator for long-form tutorials.
- **🌗 Zero-Flash Dark Mode:** Native Svelte 5 `$state` store with OS preference synchronization and zero flash.
- **🌐 SEO & AI Discoverability:** Prerendered HTML, dynamic XML/XSL sitemaps, RSS feeds, `/llms.txt` AI context endpoint, and OpenGraph social preview cards.

---

## 🛠️ Tech Stack

- **Framework:** [SvelteKit 3](https://kit.svelte.dev/) + [Svelte 5](https://svelte.dev/)
- **UI Primitives & Design System:** Powered by [Yaxa UI](https://yaxa.vercel.app) (`yaxa-svelte` v2.16.0 + `yaxa-svelte/seo`)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/), `@tailwindcss/typography`, OKLCH palette
- **Content Engine:** [MDsveX 1.0](https://mdsvex.pngwn.io/) (`?metadata` lazy-loaded guides + build-time lessons)
- **Syntax Highlighting:** Pure JavaScript Zero-WASM Multi-Language Tokenizer
- **Theme Management:** Native Svelte 5 Runes Reactive Store (`theme.svelte.ts`)
- **Icons:** [@lucide/svelte](https://lucide.dev/guide/packages/lucide-svelte)
- **Deployment Adapter:** `@sveltejs/adapter-static` (Edge-hosted on Cloudflare Pages)

---

## 🚀 Getting Started Locally

### Prerequisites

- Node.js 24+
- pnpm 12+ (or npm / yarn)

### Installation & Run

```bash
# Clone repository
git clone https://github.com/FuntionalFrost/svelteacademy.git
cd svelteacademy

# Install dependencies
pnpm install

# Start development server
pnpm run dev
```

Visit `http://localhost:5173` to explore the academy locally.

---

## 🧪 Quality Scripts

```bash
pnpm run check      # Run type checking via svelte-check
pnpm run lint       # Run Prettier style check & ESLint
pnpm run format     # Auto-format all code with Prettier
pnpm run build      # Compile production Edge prerender bundle
pnpm run preview    # Preview production build locally
```

---

## 📁 Directory Structure

```text
svelteacademy/
├── src/
│   ├── lib/
│   │   ├── components/               # Svelte 5 UI primitives & interactive widgets
│   │   │   ├── ClassStateVisualizer.svelte  # Shared class state inspector
│   │   │   ├── CodeComparison.svelte       # Side-by-side framework comparison widget
│   │   │   ├── CommandPalette.svelte       # Universal ⌘K search palette
│   │   │   ├── InteractiveRuneDemo.svelte  # Live signal mutation counter
│   │   │   ├── ProgressBar.svelte          # Reading progress bar
│   │   │   ├── RuneVisualizer.svelte       # $effect execution log inspector
│   │   │   ├── SEO.svelte                  # Dynamic metadata and OG tags
│   │   │   ├── SuperSvelteBanner.svelte    # SaaS ecosystem callout
│   │   │   ├── TableOfContents.svelte      # Sticky TOC observer sidebar
│   │   │   └── ThemeToggle.svelte          # Dark/Light mode switcher
│   │   └── content/
│   │       ├── cheatsheet.ts         # Runes syntax dataset & card search definitions
│   │       ├── curriculum.ts         # 36 curriculum lessons across 4 tracks
│   │       ├── guides.ts             # Guide catalog metadata & slug resolution
│   │       ├── guides/               # 30 MDsveX production architecture guides
│   │       └── learn/                # 36 MDsveX interactive lessons
│   └── routes/
│       ├── +layout.svelte            # Root layout with navbar and footer
│       ├── +layout.ts                # Global prerender = true Edge configuration
│       ├── +page.svelte              # Landing page hero & comparison showcase
│       ├── cheatsheet/               # Svelte 5 Runes reference guide
│       ├── guides/                   # Guide catalog & dynamic reader ([slug])
│       ├── learn/                    # 36-lesson interactive curriculum & reader ([track]/[slug])
│       ├── llms.txt/                 # Static llms.txt AI search context endpoint
│       ├── playground/               # Live interactive signal sandbox
│       ├── robots.txt/               # Prerendered robots.txt endpoint
│       ├── rss.xml/                  # Syndication RSS feed
│       ├── sitemap.xml/              # Dynamic XML sitemap
│       └── sitemap.xsl/              # Styled XSL stylesheet for sitemap.xml
├── CONTRIBUTING.md                   # Community contribution guidelines
├── LICENSE                           # MIT License
└── vite.config.ts                    # Vite 8 build pipeline & SvelteKit/MDsveX config
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Check out our [Contributing Guide](CONTRIBUTING.md) to learn how to add new guides, update cheatsheet runes, or build interactive playground visualizers.

---

## 📜 License

This project is open source and available under the [MIT License](LICENSE).

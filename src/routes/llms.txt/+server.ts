// src/routes/llms.txt/+server.ts
import { getAllTracks } from '#lib/content/curriculum.js';
import { getAllGuides } from '#lib/content/guides.js';
import { siteConfig } from '#lib/site.js';
import { createLlmsTxtHandler } from 'yaxa-svelte/seo';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = createLlmsTxtHandler({
	config: siteConfig,
	sections: [
		{
			title: 'Core Platform',
			description: 'Interactive Svelte 5 & SvelteKit 3 learning suite.',
			links: [
				{
					title: 'Home',
					url: '/',
					description: 'React 19 vs Svelte 5 comparisons and platform overview'
				},
				{
					title: 'Interactive Curriculum',
					url: '/learn',
					description: '36 structured lessons across 4 Svelte 5 & SvelteKit tracks'
				},
				{
					title: 'Signal Sandbox & Playground',
					url: '/playground',
					description: 'Live $state, $derived, $effect, and class state visualizers'
				},
				{
					title: 'Runes Cheatsheet',
					url: '/cheatsheet',
					description: 'Searchable reference for Svelte 5 runes and SvelteKit APIs'
				},
				{
					title: 'Architecture Guides',
					url: '/guides',
					description: 'Deep-dive developer guides and framework comparisons'
				}
			]
		},
		{
			title: 'Curriculum Tracks',
			description: 'Guided 36-lesson Svelte 5 & SvelteKit learning path.',
			links: getAllTracks().flatMap((track) =>
				track.lessons.map((lesson) => ({
					title: `${track.title}: ${lesson.title}`,
					url: `/learn/${track.id}/${lesson.slug}`,
					description: lesson.description
				}))
			)
		},
		{
			title: 'Developer Guides',
			description: 'In-depth Svelte 5 and SvelteKit production guides.',
			links: getAllGuides().map((guide) => ({
				title: guide.title,
				url: `/guides/${guide.slug}`,
				description: guide.description
			}))
		}
	],
	notes: [
		'Sitemap: https://svelteacademy.pages.dev/sitemap.xml',
		'RSS Feed: https://svelteacademy.pages.dev/rss.xml'
	]
});

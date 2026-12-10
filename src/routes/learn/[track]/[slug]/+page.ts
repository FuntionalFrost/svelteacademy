// src/routes/learn/[track]/[slug]/+page.ts
import { getAdjacentLessons, getLesson, getTrack } from '#lib/content/curriculum.js';
import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import type { PageLoad } from './$types';

interface MarkdownModule {
	default: Component;
	metadata?: Record<string, unknown>;
}

const modules = import.meta.glob<MarkdownModule>('/src/lib/content/learn/*/*.md');

export const load: PageLoad = async ({ params }) => {
	const { track, slug } = params;
	const lessonMeta = getLesson(track, slug);
	const trackMeta = getTrack(track);

	if (!lessonMeta || !trackMeta) {
		error(404, `Lesson "${slug}" in track "${track}" was not found in curriculum.`);
	}

	const path = `/src/lib/content/learn/${track}/${slug}.md`;
	const loadModule = modules[path];

	if (!loadModule) {
		error(404, `Lesson content for "${track}/${slug}" could not be loaded.`);
	}

	const mod = await loadModule();

	const { prevLesson, nextLesson } = getAdjacentLessons(track, slug);

	return {
		lesson: lessonMeta,
		track: trackMeta,
		content: mod.default,
		prevLesson,
		nextLesson
	};
};

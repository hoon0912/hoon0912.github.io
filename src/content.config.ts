import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 형식 검사는 src/lib/notes.ts에서 한 번에 한다. 빠진 항목을 한국어로 모두 모아 알려주기 위해서다.
const notes = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './src/content/notes' }),
  schema: z.looseObject({}),
});

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: z.looseObject({}),
});

export const collections = { notes, posts };

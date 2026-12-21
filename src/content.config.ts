import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const link = z.object({ label: z.string(), url: z.string().url() });

// One file per project. `section: earlier` puts it in the short list at the bottom.
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    summary: z.string(),
    years: z.string(),
    section: z.enum(['main', 'earlier']).default('main'),
    order: z.number().default(100),
    links: z.array(link).default([]),
    image: z.string().optional(), // a name from dither.config.json
    imageAlt: z.string().optional(),
  }),
});

// Papers and Reads share one shape: the source, when you read it, and your take (the file body).
const readSchema = z.object({
  title: z.string(),
  author: z.string(),
  url: z.string().url().optional(),
  read: z.coerce.date(),
  draft: z.boolean().default(false),
});

const papers = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/papers' }),
  schema: readSchema,
});

// `kind` sets the margin's date line: "Read …", "Talk, watched …", "Interview, watched …", "Podcast, listened …".
const reads = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/reads' }),
  schema: readSchema.extend({ kind: z.enum(['article', 'talk', 'interview', 'podcast']).default('article') }),
});

// Posts. `written` is the journal date for backlog posts; it shows as "Written … edited …".
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    written: z.coerce.date().optional(),
    summary: z.string().optional(),
    image: z.string().optional(), // a name from dither.config.json
    imageAlt: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

// Papers I wrote. Shown as citations at the top of /projects/, newest first.
const publications = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/publications' }),
  schema: z.object({
    title: z.string(),
    authors: z.string(),
    venue: z.string(),
    year: z.number(),
    url: z.string().url(),
    status: z.enum(['published', 'manuscript']),
  }),
});

export const collections = { projects, publications, papers, reads, posts };

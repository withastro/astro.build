import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import authors from './data/authors/authors.json';
import { IntegrationCategories } from './data/integration-categories.js';

const seoSchema = z.object({
	title: z.string().min(5).max(120),
	description: z.string().min(15).max(160),
	image: z
		.object({
			src: z.string().default('/og/social.jpg'),
			alt: z.string().default('Build the web you want'),
		})
		.prefault({}),
	pageType: z.enum(['website', 'article']).default('website'),
	robots: z
		.object({
			index: z.boolean().default(true),
			follow: z.boolean().default(true),
		})
		.prefault({}),
});

export const collections = {
	authors: defineCollection({
		loader: file('src/data/authors/authors.json'),
		schema: ({ image }) =>
			z.strictObject({
				image: image().optional(),
				name: z.string(),
				twitter: z.url().optional(),
				mastodon: z.url().optional(),
				bluesky: z.url().optional(),
				github: z.url().optional(),
			}),
	}),
	blog: defineCollection({
		loader: glob({ base: './src/content/blog', pattern: '*.mdx' }),
		schema: z.object({
			title: z.string().describe('The blog post title.'),
			description: z
				.string()
				.describe(
					'Summary of this blog post. Appears on the blog index as well as in metadata displayed on social media.',
				),
			homepageLink: z
				.object({
					title: z.string().max(32).describe('Very short call-out, e.g. `Astro 4.14` or `New!`.'),
					subtitle: z
						.string()
						.max(50)
						.optional()
						.describe(
							'Short tagline attracting attention to the post, e.g. `New experimental Content Layer API` or `Announcing Astro DB`. Avoid punctuation and keep things punchy.',
						),
				})
				.optional()
				.describe('Configure the homepage banner link for this post if it’s the most recent post.'),
			publishDate: z.coerce
				.date()
				.describe(
					'A date string or YAML date that is compatible with JavaScript’s `new Date()` constructor.',
				),
			authors: z
				.enum(Object.keys(authors) as [keyof typeof authors, ...(keyof typeof authors)[]])
				.array()
				.describe('A list of authors of this blog post, e.g. `["erika", "matt"]`'),
			socialImage: z
				.string()
				.optional()
				.describe(
					'Path to the open graph image for this blog post to display in social media previews, e.g. `/src/content/blog/_images/my-post/og-image.webp`.\n\n' +
						'This should be pre-optimized as a WebP to ensure good performance.',
				),
			coverImage: z
				.string()
				.optional()
				.describe(
					'Path to the cover image displayed at the top of the blog post and on the blog index, e.g. `/src/content/blog/_images/my-post/cover-image.webp`.\n\n' +
						'This should be pre-optimized as a WebP to ensure good performance.',
				),
			lang: z.enum(['en']).default('en').describe('The language of this blog post (optional)'),
			related: z.array(z.string()).default([]),
		}),
	}),
	caseStudies: defineCollection({
		loader: glob({ base: './src/content/caseStudies', pattern: '*.mdx' }),
		schema: z
			.object({
				seo: seoSchema.optional(),
				title: z.string(),
				description: z.string(),
				publishDate: z.coerce.date(),
				authors: z.array(z.string()),
				socialImage: z.string().optional(),
				coverImage: z.string().optional(),
				lang: z.enum(['en']).default('en'),
				headerImage: z.string().optional(),
				coverGradientFrom: z.string(),
				coverGradientTo: z.string(),
			})
			// adding this extra flag to differentiate it in lists
			.transform((study) => ({ ...study, isCaseStudy: true })),
	}),
	integrations: defineCollection({
		loader: file('./src/content/integrations.json'),
		schema: z.strictObject({
			id: z.string().describe('Name of the package as it is published to NPM'),
			description: z.string().optional(),
			image: z.string().optional(),
			categories: z.array(
				z.enum(Array.from(IntegrationCategories.keys()) as [string, ...string[]]),
			),
			repoUrl: z.url().optional(),
			npmUrl: z.url(),
			homepageUrl: z.url().optional(),
			official: z.boolean().default(false),
			toolbar: z.number().min(1).optional(),
			downloads: z.number().min(0).default(0),
			downloadFactor: z.number().min(0).default(1),
			badge: z.string().optional(),
			created: z.string(),
		}),
	}),
	pages: defineCollection({
		loader: glob({ base: './src/content/pages', pattern: '**/*.{md,mdx}' }),
		schema: ({ image }) =>
			z.discriminatedUnion('pageLayout', [
				z.object({
					seo: seoSchema,
					locale: z.enum(['en']).default('en'),
					pageLayout: z.literal('blog'),
					image: image(),
				}),
				z.object({
					seo: seoSchema,
					locale: z.enum(['en']).default('en'),
					pageLayout: z.literal('legal').optional(),
					updated_date: z.date().describe('The date this content was last updated.'),
				}),
			]),
	}),
	partials: defineCollection({
		loader: glob({ base: './src/content/partials', pattern: '*.md' }),
		schema: z.object({}),
	}),
	quotes: defineCollection({
		loader: glob({ base: './src/content/quotes', pattern: '*.md' }),
		schema: z.object({
			author: z.object({
				handle: z.string(),
				avatar: z.object({
					src: z.string(),
					alt: z.string().optional(),
				}),
			}),
			url: z.url(),
			published: z.date(),
		}),
	}),
	showcase: defineCollection({
		loader: glob({
			base: './src/content/showcase',
			pattern: '*.yml',
			// Showcase filenames are based on the site URL, and we don’t want Astro to strip out periods,
			// so we just remove the file extension and otherwise do nothing.
			generateId: ({ entry }) => entry.split('.').slice(0, -1).join('.'),
		}),
		schema: ({ image }) =>
			z.object({
				title: z
					.string()
					.min(1)
					.refine((value) => value !== 'Just a moment...', {
						error:
							"A showcase entry's title cannot be 'Just a moment...' which usually indicates a loading error.\nMake sure to update the title manually.\n",
					})
					.refine((value) => value !== 'Vercel Security Checkpoint', {
						error:
							"A showcase entry's title cannot be 'Vercel Security Checkpoint' which usually indicates a loading error.\nMake sure to update the title manually.\n",
					})
					.refine((value) => value !== 'Checking your browser before accessing. Just a moment...', {
						error:
							"A showcase entry's title cannot be 'Checking your browser before accessing. Just a moment...' which usually indicates a loading error.\nMake sure to update the title manually.\n",
					}),
				image: image(),
				url: z.url(),
				featured: z.number().min(1).optional(),
				highlight: z.boolean().default(false),
				dateAdded: z.date(),
				categories: z
					.enum([
						'starlight',
						'personal',
						'tech',
						'marketing',
						'entertainment',
						'landing',
						'blog',
						'portfolio',
						'docs',
						'e-commerce',
						'other',
					])
					.array()
					.default([]),
			}),
	}),
	agencies: defineCollection({
		loader: glob({ base: './src/content/agencies', pattern: '**/*.md' }),
		schema: ({ image }) =>
			z.strictObject({
				name: z.string(),
				location: z.string(),
				url: z.url(),
				contactLink: z.url().or(z.string().startsWith('mailto:')).optional(),
				image: image(),
				imageAlt: z.string(),
				description: z.string(),
			}),
	}),
	promos: defineCollection({
		loader: file('./src/content/promos/promos.yml'),
		schema: ({ image }) =>
			z.object({
				href: z.string(),
				title: z.string(),
				eyebrow: z.string().optional(),
				description: z.string(),
				image: z
					.object({
						alt: z.string(),
						src: image(),
					})
					.optional(),
			}),
	}),
	/** This collection is for use in “What’s New” blog posts only. Theme catalogue pages should use the dev portal API. */
	themesForBlogPosts: defineCollection({
		loader: file('./src/content/themes/themes.json'),
		schema: ({ image }) =>
			z.object({
				slug: z.string(),
				title: z.string(),
				image: image(),
				author: z.string(),
				publishDate: z.coerce.date(),
			}),
	}),
};

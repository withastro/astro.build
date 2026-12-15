import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'astro-build',
		compatibilityDate: '2025-05-13',
		compatibilityFlags: ['nodejs_compat'],
		// Don't expose the production *.workers.dev URL; the site is served via its custom domain.
		workersDev: false,
		observability: {
			enabled: true,
		},
		env: {
			site_assets: bindings.r2({
				name: 'site-assets',
			}),
		},
	},
});

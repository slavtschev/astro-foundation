import type { AstroIntegration } from 'astro';

/** Dev-only pages (framework-owned). The routes are injected for `astro dev` and never exist in builds. */
export function devPages(): AstroIntegration {
  return {
    name: 'astro-foundation:dev-pages',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command !== 'dev') return;
        injectRoute({
          pattern: '/dev/tokens',
          entrypoint: new URL('./tokens.astro', import.meta.url),
        });
      },
    },
  };
}

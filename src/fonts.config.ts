import type { AstroUserConfig } from 'astro';
// import { fontProviders } from 'astro/config';

// Font families for the Astro Fonts API (project-owned). Only the weights and styles in HANDOFF §3.2.
// Fonts API variables use the --ff-{family-slug} prefix; tokens.css maps roles onto them
// (--font-body: var(--ff-brand-sans)). Add each variable to site.fonts in src/site.config.ts.
export const fonts: NonNullable<AstroUserConfig['fonts']> = [
  // {
  //   provider: fontProviders.local(),
  //   name: 'Brand Sans',
  //   cssVariable: '--ff-brand-sans',
  //   fallbacks: ['sans-serif'],
  //   options: { variants: [
  //     { weight: 400, style: 'normal', src: ['./src/assets/fonts/BrandSans-Regular.woff2'] },
  //     { weight: 600, style: 'normal', src: ['./src/assets/fonts/BrandSans-SemiBold.woff2'] },
  //   ] },
  // },
];

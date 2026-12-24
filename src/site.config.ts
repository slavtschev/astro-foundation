import type { SiteConfig } from './lib/types';

export const site = {
  name: 'TODO(project)',
  url: 'https://example.com',
  lang: 'en',
  locale: 'en_US',
  defaultTitle: 'TODO(project)',
  titleTemplate: '%s · TODO(project)',
  description: 'TODO(content)',
  indexable: false,
  launchedOn: null,
  icons: { svg: '/favicon.svg' },
  fonts: [],
  labels: { skipLink: 'Skip to content' },
  sitemapExclude: ['/404/'],
} satisfies SiteConfig;

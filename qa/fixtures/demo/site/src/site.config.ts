import type { SiteConfig } from './lib/types';
// Written by qa/demo.mjs for each case.
import state from './data/state.json';

export const site = {
  name: 'Demo',
  url: 'https://example.com',
  lang: 'en',
  locale: 'en_US',
  defaultTitle: 'Demo',
  titleTemplate: '%s · Demo',
  description: 'A small site that proves the editing rules. It is only built by the demo test.',
  indexable: state.indexable,
  launchedOn: state.launchedOn,
  icons: {},
  fonts: [],
  labels: { skipLink: 'Skip to content' },
  sitemapExclude: [],
} satisfies SiteConfig;

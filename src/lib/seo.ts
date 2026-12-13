import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { CONTEXT } from 'astro:env/server';
import type { SiteConfig } from './types';
import { absoluteUrl, normalizePath } from './url';

export interface SeoProps {
  title?: string;
  description?: string;
  canonical?: string;
  image?: ImageMetadata | string;
  imageAlt?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  nofollow?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

export interface ResolvedSeo {
  title: string;
  description: string;
  canonical: string;
  robots: string | null;
  og: Record<string, string | number | undefined>;
  twitter: Record<string, string | undefined>;
  jsonLd: string | null;
}

/**
 * Local production builds behave like production (check-dist validates them);
 * Netlify deploy previews and branch deploys never index.
 */
export function isIndexable(site: SiteConfig): boolean {
  return (
    site.indexable &&
    import.meta.env.PROD &&
    (CONTEXT === undefined || CONTEXT === 'production')
  );
}

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

async function resolveImage(image: SeoProps['image'], site: SiteConfig) {
  if (image && typeof image === 'object') {
    const img = await getImage({
      src: image,
      width: OG_WIDTH,
      height: OG_HEIGHT,
      fit: 'cover',
      format: 'jpg',
    });
    return { url: absoluteUrl(img.src, site.url), width: OG_WIDTH, height: OG_HEIGHT };
  }
  const src = image ?? site.ogImage;
  return src ? { url: absoluteUrl(src, site.url), width: undefined, height: undefined } : null;
}

export async function resolveSeo(
  props: SeoProps,
  { url, site }: { url: URL; site: SiteConfig },
): Promise<ResolvedSeo> {
  const title = props.title ? site.titleTemplate.replace('%s', props.title) : site.defaultTitle;
  const description = props.description ?? site.description;
  const canonical = absoluteUrl(props.canonical ?? normalizePath(url.pathname), site.url);
  const type = props.type ?? 'website';

  let robots: string | null;
  if (!isIndexable(site)) robots = 'noindex, nofollow';
  else {
    const parts = [props.noindex && 'noindex', props.nofollow && 'nofollow'].filter(Boolean);
    robots = parts.length ? parts.join(', ') : null;
  }

  const image = await resolveImage(props.image, site);
  const imageAlt = props.imageAlt ?? (props.image ? undefined : site.ogImageAlt);

  const og: ResolvedSeo['og'] = {
    'og:type': type,
    'og:title': title,
    'og:description': description,
    'og:url': canonical,
    'og:site_name': site.name,
    'og:locale': site.locale,
    'og:image': image?.url,
    'og:image:width': image?.width,
    'og:image:height': image?.height,
    'og:image:alt': image ? imageAlt : undefined,
    'article:published_time': type === 'article' ? props.publishedTime : undefined,
    'article:modified_time': type === 'article' ? props.modifiedTime : undefined,
  };

  const twitter: ResolvedSeo['twitter'] = {
    'twitter:card': image ? 'summary_large_image' : 'summary',
    'twitter:site': site.twitterSite,
  };

  // `<` escaped so a string containing </script> can't end the script element.
  const jsonLd = props.jsonLd ? JSON.stringify(props.jsonLd).replace(/</g, '\\u003c') : null;

  return { title, description, canonical, robots, og, twitter, jsonLd };
}

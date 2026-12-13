// Sanity image URLs (framework-owned, from extras/sanity). Served by Sanity's image CDN.
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { SANITY_DATASET, SANITY_PROJECT_ID } from 'astro:env/server';

const builder = createImageUrlBuilder({ projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET });

/** A URL builder for one image. The image's crop and hotspot are applied automatically. */
export function urlFor(source: SanityImageSource) {
  return builder.image(source).auto('format');
}

/** A srcset string for the given widths; with aspectRatio (width ÷ height) the image is cropped to it. */
export function srcSet(
  source: SanityImageSource,
  widths: number[],
  { aspectRatio }: { aspectRatio?: number } = {},
): string {
  return widths
    .map((w) => {
      const url = aspectRatio
        ? urlFor(source)
            .width(w)
            .height(Math.round(w / aspectRatio))
            .fit('crop')
        : urlFor(source).width(w);
      return `${url.url()} ${w}w`;
    })
    .join(', ');
}

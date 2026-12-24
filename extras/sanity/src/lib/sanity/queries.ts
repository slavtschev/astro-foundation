// GROQ queries (from extras/sanity). Examples only: projects replace them with queries
// derived from their content model (HANDOFF §11, docs/sanity.md §4–§5).
import { defineQuery } from 'groq';

/** Site-wide settings, a singleton document. */
export const SITE_SETTINGS_QUERY = defineQuery(`*[_type == "siteSettings"][0]{
  title,
  description,
  "ogImage": ogImage{ ..., asset->{ _id, metadata { dimensions, lqip } } }
}`);

/** One page by slug, with its image's dimensions for layout-stable rendering. */
export const PAGE_BY_SLUG_QUERY = defineQuery(`*[_type == "page" && slug.current == $slug][0]{
  _id,
  confirmed,
  title,
  "slug": slug.current,
  intro,
  body,
  image{ ..., alt, asset->{ _id, metadata { dimensions, lqip } } }
}`);

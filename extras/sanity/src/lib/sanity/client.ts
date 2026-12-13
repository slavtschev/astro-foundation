// Sanity client (framework-owned, from extras/sanity). Content is fetched at build time.
import { createClient, type QueryParams } from '@sanity/client';
import { SANITY_API_READ_TOKEN, SANITY_DATASET, SANITY_PROJECT_ID } from 'astro:env/server';

// Pins the API behaviour. Set it to the date Sanity was enabled in this project (YYYY-MM-DD).
const API_VERSION = '2026-12-13';

export const sanityClient = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  apiVersion: API_VERSION,
  // Fresh, published content for every build; drafts never reach the site.
  useCdn: false,
  perspective: 'published',
  token: SANITY_API_READ_TOKEN, // only for private datasets; server-side only
});

/**
 * Runs a GROQ query. A failure rethrows with the label, so the build fails with a clear message
 * instead of deploying half-empty pages.
 */
export async function fetchQuery<T = unknown>(
  query: string,
  params: QueryParams = {},
  label = 'query',
): Promise<T> {
  try {
    return await sanityClient.fetch<T>(query, params);
  } catch (error) {
    throw new Error(`Sanity ${label} failed: ${(error as Error).message}`, { cause: error });
  }
}

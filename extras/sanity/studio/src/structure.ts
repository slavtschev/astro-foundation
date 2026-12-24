import type { StructureResolver } from 'sanity/structure';

/** Types with a `confirmed` switch. */
const CONFIRMABLE = ['service'];

/** What the client sees on the left: single pages, content, then what still needs work. */
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.listItem().singleton('siteSettings'),
      S.divider(),
      S.documentTypeListItem('service').title('Services'),
      S.divider(),
      S.listItem()
        .id('unconfirmed')
        .title('Not confirmed yet')
        .child(
          S.documentList()
            .title('Not confirmed yet')
            .apiVersion('2026-12-01')
            .filter('_type in $types && confirmed != true')
            .params({ types: CONFIRMABLE }),
        ),
      S.listItem()
        .id('no-alt')
        .title('Photos without a description')
        .child(
          S.documentList()
            .title('Photos without a description')
            .apiVersion('2026-12-01')
            .filter('defined(photo.asset) && !defined(photo.alt)'),
        ),
    ]);

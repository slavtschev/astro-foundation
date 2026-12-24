// A content type with three mistakes that check-schema has to find.
export const schemaTypes = [
  {
    name: 'service',
    type: 'document',
    fields: [
      { name: 'name', type: 'string', validation: (rule: any) => rule.required().max(48) }, // no help text
      { name: 'intro', type: 'text', description: 'One or two sentences.' }, // no limit
      {
        name: 'lengths', // parallel to prices
        type: 'array',
        description: 'Lengths in minutes.',
        validation: (rule: any) => rule.max(6),
        of: [{ type: 'number' }],
      },
      {
        name: 'prices',
        type: 'array',
        description: 'Prices in euro.',
        validation: (rule: any) => rule.max(6),
        of: [{ type: 'number' }],
      },
    ],
  },
];

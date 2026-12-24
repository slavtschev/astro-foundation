import { defineField, defineType } from 'sanity';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({
      name: 'phone',
      type: 'string',
      description: 'The number as visitors read it, for example 0888 123 456.',
      validation: (rule) => rule.required().max(24),
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
});

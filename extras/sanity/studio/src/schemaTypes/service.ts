import { defineArrayMember, defineField, defineType } from 'sanity';

/** Example type. It shows the patterns a project copies: limits, help texts, rows and `confirmed`. */
export const service = defineType({
  name: 'service',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      type: 'string',
      description: 'The name visitors see in the list and at the top of the page.',
      validation: (rule) => rule.required().max(48),
    }),
    defineField({
      name: 'slug',
      title: 'Address',
      type: 'slug',
      description: 'The end of the page address. If you change it, the old address keeps working.',
      options: { source: 'name', maxLength: 64 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'intro',
      type: 'text',
      rows: 3,
      description: 'One or two sentences under the name.',
      validation: (rule) => rule.required().max(180),
    }),
    defineField({
      name: 'options',
      title: 'Lengths and prices',
      type: 'array',
      description: 'One row for each length, with its price beside it.',
      validation: (rule) => rule.max(6),
      of: [
        defineArrayMember({
          name: 'option',
          type: 'object',
          fields: [
            defineField({
              name: 'minutes',
              type: 'number',
              description: 'Length in minutes.',
              validation: (rule) => rule.required().integer().min(5).max(300),
            }),
            defineField({
              name: 'price',
              type: 'number',
              description: 'Price in euro, numbers only.',
              validation: (rule) => rule.required().min(0).max(2000),
            }),
          ],
          preview: {
            select: { minutes: 'minutes', price: 'price' },
            prepare: ({ minutes, price }) => ({ title: `${minutes ?? '?'} min, €${price ?? '?'}` }),
          },
        }),
      ],
    }),
    defineField({
      name: 'photo',
      type: 'image',
      description: 'The original photo, not cropped and not from social media.',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Description of the photo',
          type: 'string',
          description: 'What someone who can’t see the photo needs to know, in one sentence.',
          validation: (rule) => rule.required().max(125),
        }),
      ],
    }),
    defineField({
      name: 'confirmed',
      type: 'boolean',
      description: 'Switch this on once every fact above is right. Until then, visitors don’t see it.',
      initialValue: false,
    }),
  ],
  preview: {
    select: { title: 'name', media: 'photo', confirmed: 'confirmed' },
    prepare: ({ title, media, confirmed }) => ({
      title,
      media,
      subtitle: confirmed ? undefined : 'Not confirmed yet',
    }),
  },
});

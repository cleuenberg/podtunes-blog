import { collection, config, fields } from '@keystatic/core';
import { block, wrapper } from '@keystatic/core/content-components';
import { categories } from './src/lib/categories';
import { reservedSlugs } from './src/lib/reserved-slugs';

// Keep the fields in sync with the schema in src/content.config.ts.

const images = {
  directory: 'src/assets/posts',
  // Relative to the article file, so Astro can optimise the images.
  publicPath: '../../assets/posts/',
};

const reserved = [...reservedSlugs].join('|');

export default config({
  storage: { kind: 'local' },
  ui: { brand: { name: 'podtunes blog' } },
  collections: {
    posts: collection({
      label: 'Articles',
      path: 'src/content/posts/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'status', 'publishedAt'],
      previewUrl: '/blog/{slug}/',
      schema: {
        title: fields.slug({
          name: { label: 'Title', validation: { isRequired: true } },
          slug: {
            label: 'Slug',
            description:
              'Address of the article: /blog/<slug>/. Do not change it after publishing.',
            validation: {
              pattern: {
                regex: new RegExp(
                  `^(?!(?:${reserved})$)[a-z0-9]+(?:-[a-z0-9]+)*$`,
                ),
                message:
                  'Lowercase letters, digits and hyphens only, and not the name of a fixed page',
              },
            },
          },
        }),
        description: fields.text({
          label: 'Description',
          description: 'For search engines and previews, up to 160 characters.',
          multiline: true,
          validation: { isRequired: true, length: { min: 1, max: 160 } },
        }),
        status: fields.select({
          label: 'Status',
          description: 'Only published articles appear on the live blog.',
          options: [
            { label: 'Draft', value: 'draft' },
            { label: 'Review', value: 'review' },
            { label: 'Published', value: 'published' },
          ],
          defaultValue: 'draft',
        }),
        publishedAt: fields.date({
          label: 'Published on',
          description: 'Required when the status is Published.',
        }),
        updatedAt: fields.date({ label: 'Updated on' }),
        category: fields.select({
          label: 'Category',
          options: categories.map((value) => ({
            label: value[0].toUpperCase() + value.slice(1),
            value,
          })),
          defaultValue: 'artists',
        }),
        tags: fields.array(
          fields.text({ label: 'Tag', validation: { isRequired: true } }),
          { label: 'Tags', itemLabel: (props) => props.value },
        ),
        lang: fields.select({
          label: 'Language',
          options: [
            { label: 'English', value: 'en' },
            { label: 'German', value: 'de' },
          ],
          defaultValue: 'en',
        }),
        author: fields.relationship({
          label: 'Author',
          description: 'Christian Leuenberg if left empty.',
          collection: 'authors',
        }),
        aiAssisted: fields.checkbox({
          label: 'Researched with AI',
          description: 'Shows the transparency notice below the article.',
        }),
        cover: fields.object(
          {
            src: fields.image({ label: 'Image', ...images }),
            alt: fields.text({
              label: 'Alternative text',
              description:
                'What the image shows, for people who cannot see it.',
            }),
            credit: fields.text({ label: 'Credit' }),
          },
          { label: 'Cover' },
        ),
        artists: fields.array(
          fields.object({
            name: fields.text({
              label: 'Name',
              validation: { isRequired: true },
            }),
            feedGuid: fields.text({ label: 'Feed GUID' }),
            publisherGuid: fields.text({ label: 'Publisher GUID' }),
            npub: fields.text({ label: 'Nostr npub' }),
          }),
          {
            label: 'Artists',
            itemLabel: (props) => props.fields.name.value || 'New artist',
          },
        ),
        sources: fields.array(
          fields.object({
            title: fields.text({
              label: 'Title',
              validation: { isRequired: true },
            }),
            url: fields.url({ label: 'URL', validation: { isRequired: true } }),
          }),
          {
            label: 'Sources',
            itemLabel: (props) => props.fields.title.value || 'New source',
          },
        ),
        disclosure: fields.text({
          label: 'Disclosure',
          description: 'For example your own part in the reviewed production.',
          multiline: true,
        }),
        nostrEventId: fields.text({
          label: 'Nostr event ID',
          description: 'Filled in by the crossposting script.',
        }),
        body: fields.mdx({
          label: 'Text',
          options: { heading: [2, 3, 4], image: images },
          components: {
            Track: block({
              label: 'Track',
              description: 'Track from the Podcast Index with player',
              schema: {
                feedGuid: fields.text({
                  label: 'Feed GUID',
                  description: 'podcast:guid of the album or single',
                  validation: { isRequired: true },
                }),
                itemGuid: fields.text({
                  label: 'Item GUID',
                  description: 'Leave empty for the first track',
                }),
                title: fields.text({
                  label: 'Fallback title',
                  description: 'Shown if the feed cannot be loaded',
                }),
              },
            }),
            Album: block({
              label: 'Album',
              description: 'Album from the Podcast Index with track list',
              schema: {
                feedGuid: fields.text({
                  label: 'Feed GUID',
                  description: 'podcast:guid of the album',
                  validation: { isRequired: true },
                }),
                title: fields.text({
                  label: 'Fallback title',
                  description: 'Shown if the feed cannot be loaded',
                }),
              },
            }),
            ArtistCard: block({
              label: 'Artist card',
              description: 'Artist with picture and links',
              schema: {
                name: fields.text({
                  label: 'Name',
                  validation: { isRequired: true },
                }),
                feedGuid: fields.text({
                  label: 'Feed GUID of a release',
                  description:
                    "Provides the picture from the artist's publisher feed, or the cover",
                }),
                image: fields.url({
                  label: 'Image URL',
                  description: 'Overrides the automatic picture',
                }),
                website: fields.url({ label: 'Website' }),
                npub: fields.text({ label: 'Nostr npub' }),
                podtunesId: fields.text({
                  label: 'podtunes artist ID',
                  description: 'From the address podtunes.app/artists/<id>',
                }),
              },
            }),
            Callout: wrapper({
              label: 'Callout',
              description: 'Highlighted box for a tip, note or disclosure',
              schema: {
                type: fields.select({
                  label: 'Type',
                  options: [
                    { label: 'Note', value: 'note' },
                    { label: 'Tip', value: 'tip' },
                    { label: 'Disclosure', value: 'disclosure' },
                  ],
                  defaultValue: 'note',
                }),
                title: fields.text({ label: 'Title' }),
              },
            }),
          },
        }),
      },
    }),
    authors: collection({
      label: 'Authors',
      path: 'src/content/authors/*',
      slugField: 'name',
      format: { data: 'json' },
      schema: {
        name: fields.slug({
          name: { label: 'Name', validation: { isRequired: true } },
        }),
        url: fields.url({ label: 'Website' }),
      },
    }),
  },
});

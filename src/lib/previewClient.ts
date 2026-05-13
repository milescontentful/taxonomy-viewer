import { createClient } from 'contentful';

/**
 * Creates a Contentful Preview API client with all-locales mode enabled.
 * Uses host: 'preview.contentful.com' so draft (unpublished) content is returned.
 * withAllLocales replaces the deprecated locale:'*' query parameter and returns
 * every locale's fields in a single request.
 */
export function createPreviewClient(spaceId: string, previewToken: string, environment = 'master') {
  return createClient({
    space: spaceId,
    accessToken: previewToken,
    host: 'preview.contentful.com',
    environment,
  }).withAllLocales;
}

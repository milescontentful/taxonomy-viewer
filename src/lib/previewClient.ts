import { createClient, type ContentfulClientApi } from 'contentful';

/**
 * Creates a Contentful Preview API client.
 * Uses host: 'preview.contentful.com' so draft (unpublished) content is returned.
 */
export function createPreviewClient(
  spaceId: string,
  previewToken: string,
  environment = 'master'
): ContentfulClientApi<undefined> {
  return createClient({
    space: spaceId,
    accessToken: previewToken,
    host: 'preview.contentful.com',
    environment,
  });
}

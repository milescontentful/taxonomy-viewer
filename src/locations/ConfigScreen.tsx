import { useCallback, useState, useEffect } from 'react';
import { ConfigAppSDK } from '@contentful/app-sdk';
import {
  Heading,
  Form,
  FormControl,
  TextInput,
  Paragraph,
  Flex,
  Note,
} from '@contentful/f36-components';
import { css } from 'emotion';
import { useSDK } from '@contentful/react-apps-toolkit';
import type { AppInstallationParameters } from '../types';

const ConfigScreen = () => {
  const [parameters, setParameters] = useState<AppInstallationParameters>({});
  const sdk = useSDK<ConfigAppSDK>();

  const onConfigure = useCallback(async () => {
    const currentState = await sdk.app.getCurrentState();
    return {
      parameters,
      targetState: currentState,
    };
  }, [parameters, sdk]);

  useEffect(() => {
    sdk.app.onConfigure(() => onConfigure());
  }, [sdk, onConfigure]);

  useEffect(() => {
    (async () => {
      const currentParameters = await sdk.app.getParameters<AppInstallationParameters>();
      if (currentParameters) {
        setParameters(currentParameters);
      }
      sdk.app.setReady();
    })();
  }, [sdk]);

  return (
    <Flex flexDirection="column" className={css({ margin: '80px auto', maxWidth: '720px' })}>
      <Heading as="h1" marginBottom="spacingXs">
        Meta Slide Library
      </Heading>
      <Paragraph fontColor="gray600" marginBottom="spacingL">
        Configure the slide library app. Delivery and preview tokens enable the Page location to
        browse and filter slide decks. If left empty, the app will use the SDK CMA client instead.
      </Paragraph>

      <Form>
        <FormControl>
          <FormControl.Label>Content Delivery API Token</FormControl.Label>
          <TextInput
            value={parameters.deliveryToken ?? ''}
            onChange={(e) => setParameters((p) => ({ ...p, deliveryToken: e.target.value }))}
            placeholder="Paste your CDA access token"
            type="password"
          />
          <FormControl.HelpText>
            Used to fetch published slide decks in the Page location.
          </FormControl.HelpText>
        </FormControl>

        <FormControl>
          <FormControl.Label>Content Preview API Token</FormControl.Label>
          <TextInput
            value={parameters.previewToken ?? ''}
            onChange={(e) => setParameters((p) => ({ ...p, previewToken: e.target.value }))}
            placeholder="Paste your CPA preview token"
            type="password"
          />
          <FormControl.HelpText>
            Used to fetch draft/unpublished content in the Entry Editor preview.
          </FormControl.HelpText>
        </FormControl>
      </Form>

        <FormControl>
          <FormControl.Label>OpenAI API Key</FormControl.Label>
          <TextInput
            value={parameters.openAiApiKey ?? ''}
            onChange={(e) => setParameters((p) => ({ ...p, openAiApiKey: e.target.value }))}
            placeholder="sk-..."
            type="password"
          />
          <FormControl.HelpText>
            Powers the "Suggest Taxonomy" AI action in the Sidebar. Uses GPT-4o to analyze slide
            content and recommend concept tags from the Meta taxonomy.
          </FormControl.HelpText>
        </FormControl>

      <Note variant="primary" className={css({ marginTop: '24px' })}>
        Taxonomy is managed in the{' '}
        <strong>Taxonomy manager</strong> at the organization level — no configuration needed here.
        Concept Schemes are imported via CLI from{' '}
        <code>taxonomy/meta-taxonomy.json</code>.
      </Note>
    </Flex>
  );
};

export default ConfigScreen;

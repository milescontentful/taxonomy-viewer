import { useCallback, useState, useEffect } from 'react';
import { ConfigAppSDK } from '@contentful/app-sdk';
import {
  Heading,
  Form,
  FormControl,
  TextInput,
  Paragraph,
  Note,
  Flex,
  Box,
} from '@contentful/f36-components';
import { css } from 'emotion';
import { useSDK } from '@contentful/react-apps-toolkit';
import type { AppInstallationParameters } from '../types';

const styles = {
  body: css({
    maxWidth: '680px',
    margin: '0 auto',
    padding: '40px 20px',
  }),
};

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
    <Box className={styles.body}>
      <Heading marginBottom="spacingM">Taxonomy Map Viewer — Configuration</Heading>
      <Paragraph marginBottom="spacingL">
        The Taxonomy Map Viewer displays an interactive force-directed graph of your
        organization's concept schemes, concepts, and tagged entries.
      </Paragraph>

      <Form>
        <FormControl isRequired>
          <FormControl.Label>Content Delivery API Token</FormControl.Label>
          <TextInput
            value={parameters.deliveryToken ?? ''}
            onChange={(e) => setParameters((p) => ({ ...p, deliveryToken: e.target.value }))}
            placeholder="Paste your CDA access token"
            type="password"
          />
          <FormControl.HelpText>
            Used to fetch concept schemes and concepts from your space. Create or copy a token
            from{' '}
            <a
              href="https://app.contentful.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Settings → API keys
            </a>{' '}
            in your Contentful space.
          </FormControl.HelpText>
        </FormControl>
      </Form>

      <Flex marginTop="spacingL">
        <Note variant="neutral">
          Taxonomy (concept schemes and concepts) is managed at the organization level in
          Contentful. This app reads that taxonomy and maps it to entries in your space.
        </Note>
      </Flex>
    </Box>
  );
};

export default ConfigScreen;

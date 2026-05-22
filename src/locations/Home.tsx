import { Flex, Box, Heading, Paragraph, Button, Note } from '@contentful/f36-components';
import { HomeAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';
import { css } from 'emotion';

const styles = {
  container: css({
    maxWidth: '560px',
    margin: '60px auto',
    padding: '0 20px',
    textAlign: 'center',
  }),
};

const Home = () => {
  const sdk = useSDK<HomeAppSDK>();

  return (
    <Box className={styles.container}>
      <Heading marginBottom="spacingM">Taxonomy Map Viewer</Heading>
      <Paragraph marginBottom="spacingL">
        Visualize your organization's taxonomy as an interactive force-directed graph — concept
        schemes, individual concepts, and the entries tagged with them across this space.
      </Paragraph>
      <Flex justifyContent="center" marginBottom="spacingL">
        <Button
          variant="primary"
          onClick={() => sdk.navigator.openCurrentAppPage()}
        >
          Open Taxonomy Map
        </Button>
      </Flex>
      <Note variant="neutral">
        Configure your Content Delivery API token in App Configuration to enable entry tagging
        visualization.
      </Note>
    </Box>
  );
};

export default Home;

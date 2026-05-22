import { Paragraph } from '@contentful/f36-components';
import { DialogAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';

const Dialog = () => {
  useSDK<DialogAppSDK>();
  return <Paragraph>Dialog location is not used by Taxonomy Map Viewer.</Paragraph>;
};

export default Dialog;

import { Paragraph } from '@contentful/f36-components';
import { FieldAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';

const Field = () => {
  useSDK<FieldAppSDK>();
  return <Paragraph>Field location is not used by Taxonomy Map Viewer.</Paragraph>;
};

export default Field;

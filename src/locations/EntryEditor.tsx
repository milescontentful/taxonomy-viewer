import { Paragraph } from '@contentful/f36-components';
import { EditorAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';

const EntryEditor = () => {
  useSDK<EditorAppSDK>();
  return <Paragraph>Entry Editor location is not used by Taxonomy Map Viewer.</Paragraph>;
};

export default EntryEditor;

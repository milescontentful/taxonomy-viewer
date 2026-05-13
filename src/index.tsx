import { GlobalStyles } from '@contentful/f36-components';
import { SDKProvider } from '@contentful/react-apps-toolkit';
import { ContentfulLivePreviewProvider } from '@contentful/live-preview/react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import App from './App';
import LocalhostWarning from './components/LocalhostWarning';
import { SlidePreviewPage, DeckPreviewPage } from './preview/PreviewShell';

const container = document.getElementById('root')!;
const root = createRoot(container);

const isPreviewRoute = window.location.pathname.startsWith('/preview/');

if (isPreviewRoute) {
  // Standalone Content Preview — runs outside the Contentful App SDK
  root.render(
    <BrowserRouter>
      <Routes>
        <Route path="/preview/slide/:entryId" element={<SlidePreviewPage />} />
        <Route path="/preview/deck/:entryId" element={<DeckPreviewPage />} />
      </Routes>
    </BrowserRouter>
  );
} else if (process.env.NODE_ENV === 'development' && window.self === window.top) {
  root.render(<LocalhostWarning />);
} else {
  root.render(
    <SDKProvider>
      <ContentfulLivePreviewProvider
        locale="en-US"
        enableInspectorMode
        enableLiveUpdates
      >
        <GlobalStyles />
        <App />
      </ContentfulLivePreviewProvider>
    </SDKProvider>
  );
}

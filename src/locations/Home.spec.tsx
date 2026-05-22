import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Home from './Home';

vi.mock('@contentful/react-apps-toolkit', () => ({
  useSDK: () => ({
    navigator: { openCurrentAppPage: vi.fn() },
  }),
}));

describe('Home', () => {
  it('renders the app name', () => {
    render(<Home />);
    expect(screen.getByText(/Taxonomy Map Viewer/i)).toBeTruthy();
  });

  it('renders a button to open the taxonomy map', () => {
    render(<Home />);
    expect(screen.getByText(/Open Taxonomy Map/i)).toBeTruthy();
  });
});

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ConfigScreen from './ConfigScreen';

vi.mock('@contentful/react-apps-toolkit', () => ({
  useSDK: () => ({
    app: {
      onConfigure: vi.fn(),
      getParameters: vi.fn().mockResolvedValue({}),
      setReady: vi.fn(),
      getCurrentState: vi.fn().mockResolvedValue(null),
    },
  }),
}));

describe('ConfigScreen', () => {
  it('renders the config heading', () => {
    render(<ConfigScreen />);
    expect(screen.getByText(/Taxonomy Map Viewer/i)).toBeTruthy();
  });

  it('renders the CDA token field', () => {
    render(<ConfigScreen />);
    expect(screen.getByText(/Content Delivery API Token/i)).toBeTruthy();
  });
});

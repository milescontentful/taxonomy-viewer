import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Page from './Page';

vi.mock('@contentful/react-apps-toolkit', () => ({
  useSDK: () => ({
    ids: { space: 'test-space', environment: 'master', app: 'test-app' },
    app: {
      getParameters: vi.fn().mockResolvedValue({ deliveryToken: '' }),
    },
    cma: {},
  }),
}));

vi.mock('react-force-graph-2d', () => ({
  default: () => null,
}));

describe('Page', () => {
  it('renders a loading spinner initially', () => {
    render(<Page />);
    expect(screen.getByText(/Loading taxonomy graph/i)).toBeTruthy();
  });
});

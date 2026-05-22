import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Dialog from './Dialog';

vi.mock('@contentful/react-apps-toolkit', () => ({
  useSDK: () => ({}),
}));

describe('Dialog', () => {
  it('renders without crashing', () => {
    render(<Dialog />);
    expect(screen.getByText(/not used/i)).toBeTruthy();
  });
});

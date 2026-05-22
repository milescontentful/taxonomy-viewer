import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Field from './Field';

vi.mock('@contentful/react-apps-toolkit', () => ({
  useSDK: () => ({}),
}));

describe('Field', () => {
  it('renders without crashing', () => {
    render(<Field />);
    expect(screen.getByText(/not used/i)).toBeTruthy();
  });
});

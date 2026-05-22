import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import EntryEditor from './EntryEditor';

vi.mock('@contentful/react-apps-toolkit', () => ({
  useSDK: () => ({}),
}));

describe('EntryEditor', () => {
  it('renders without crashing', () => {
    render(<EntryEditor />);
    expect(screen.getByText(/not used/i)).toBeTruthy();
  });
});

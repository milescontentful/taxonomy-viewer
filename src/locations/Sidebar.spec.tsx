import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Sidebar from './Sidebar';

vi.mock('@contentful/react-apps-toolkit', () => ({
  useSDK: () => ({
    entry: { metadata: { concepts: [] } },
    cma: {
      concept: { getMany: vi.fn().mockResolvedValue({ items: [] }) },
      conceptScheme: { getMany: vi.fn().mockResolvedValue({ items: [] }) },
    },
    window: { startAutoResizer: vi.fn(), stopAutoResizer: vi.fn() },
  }),
}));

describe('Sidebar', () => {
  it('renders without crashing', () => {
    render(<Sidebar />);
  });
});

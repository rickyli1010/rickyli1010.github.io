import React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import App from './App';

vi.mock('./client', () => ({
  client: { fetch: vi.fn().mockResolvedValue([]) },
  urlFor: () => ''
}));

test('renders every section', async () => {
  const { container } = render(<App />);

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Ricky Li'
  );
  for (const id of ['home', 'about', 'work', 'skills', 'contact']) {
    expect(container.querySelector(`#${id}`)).toBeInTheDocument();
  }
  expect(
    await screen.findByRole('button', { name: 'Send Message' })
  ).toBeInTheDocument();
});

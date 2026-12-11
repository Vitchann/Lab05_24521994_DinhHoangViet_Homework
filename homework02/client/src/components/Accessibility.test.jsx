import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { expect, it, vi } from 'vitest';
import { AppProvider } from '../state/AppStateContext.jsx';
import { ConsentProvider } from '../state/ConsentContext.jsx';
import { getJson } from '../lib/api.js';
import EvidenceDashboard from './EvidenceDashboard.jsx';

vi.mock('../lib/api.js', () => ({ getJson: vi.fn(), postJson: vi.fn() }));

it('has no axe WCAG 2.1 A/AA violations in the dashboard fallback state', async () => {
  document.documentElement.lang = 'en';
  getJson.mockImplementation((path) => Promise.resolve(
    path.includes('ban-timeline') ? { items: [], total: 0 } : { items: [], total: 0 },
  ));
  const { container } = render(<AppProvider><ConsentProvider><EvidenceDashboard /></ConsentProvider></AppProvider>);
  await screen.findByRole('heading', { name: 'Evidence reels' });
  const results = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
  });
  expect(results.violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
});

import { useEffect } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { AppProvider, useAppDispatch } from '../state/AppStateContext.jsx';
import { ChatWorkspace } from '../App.jsx';
import { apiRequest } from '../lib/api.js';

vi.mock('../lib/api.js', () => ({ apiRequest: vi.fn() }));

function SignedIn({ children }) {
  const dispatch = useAppDispatch();
  useEffect(() => dispatch({ type: 'auth/changed', user: { uid: 'member-1', displayName: 'Member', getIdToken: async () => 'test-token' } }), [dispatch]);
  return children;
}

function renderWorkspace() {
  return render(<AppProvider><SignedIn><ChatWorkspace /></SignedIn></AppProvider>);
}

describe('ChatWorkspace navigation', () => {
  it('supports drawer focus, Escape, room switching and abortable room history', async () => {
    const user = userEvent.setup();
    const media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', vi.fn(() => media));
    apiRequest.mockImplementation(async () => ({ items: [], page: 1, totalPages: 0, total: 0 }));

    const { container } = renderWorkspace();
    await screen.findByRole('heading', { name: 'Community Appeal Hub' });
    await waitFor(() => expect(apiRequest).toHaveBeenCalled());
    const firstHistorySignal = apiRequest.mock.calls[0][2].signal;
    const toggle = screen.getByRole('button', { name: /conversations/i });
    const drawer = document.getElementById('room-navigation');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(drawer).toHaveAttribute('aria-hidden', 'true');
    expect(drawer).toHaveAttribute('inert');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => expect(screen.getByRole('button', { name: /Community Appeal Hub/ })).toHaveFocus());
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(toggle).toHaveFocus());

    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: /Hen Ho Nhung Khong Yeu/ }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(await screen.findByRole('heading', { name: 'Hen Ho Nhung Khong Yeu' })).toBeInTheDocument();
    expect(firstHistorySignal.aborted).toBe(true);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(
      expect.stringContaining('/api/rooms/hen-ho-nhung-khong-yeu/messages'),
      expect.objectContaining({ uid: 'member-1' }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    ));
    const results = await axe.run(container, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    expect(results.violations.map(({ id }) => id)).toEqual([]);
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { ConsentProvider, useConsentRequest } from './ConsentContext.jsx';

function ConsentRequester({ onResolve, signal }) {
  const requestApproval = useConsentRequest();
  const [result, setResult] = useState('');
  return <>
    <button onClick={async () => {
      const approved = await requestApproval({ title: 'Review this draft', body: 'Unverified content for a consent test.', evidence: [] }, signal);
      setResult(String(approved));
      onResolve(approved);
    }}>Request approval</button>
    <output>{result}</output>
  </>;
}

it('waits for explicit approval and resolves false on cancellation', async () => {
  const onResolve = vi.fn();
  render(<ConsentProvider><ConsentRequester onResolve={onResolve} /></ConsentProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Request approval' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await screen.findByText('false');
  expect(onResolve).toHaveBeenCalledWith(false);
});

it('resolves true only after the user selects approve and stage', async () => {
  const onResolve = vi.fn();
  render(<ConsentProvider><ConsentRequester onResolve={onResolve} /></ConsentProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Request approval' }));
  expect(screen.getByText('Unverified content for a consent test.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Approve and stage draft' }));
  await screen.findByText('true');
  expect(onResolve).toHaveBeenCalledWith(true);
});

it('closes the dialog and rejects approval when the tool execution is cancelled', async () => {
  const onResolve = vi.fn();
  const controller = new AbortController();
  render(<ConsentProvider><ConsentRequester onResolve={onResolve} signal={controller.signal} /></ConsentProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Request approval' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  controller.abort();
  await screen.findByText('false');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(onResolve).toHaveBeenCalledWith(false);
});

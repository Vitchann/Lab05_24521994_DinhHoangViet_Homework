import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AppProvider, useAppDispatch, useAppState } from './AppStateContext.jsx';

it('keeps dispatch-only consumers from re-rendering on state updates', () => {
  let dispatchRenders = 0;
  function DispatchOnly() {
    const dispatch = useAppDispatch();
    dispatchRenders += 1;
    return <button onClick={() => dispatch({ type: 'page/changed', page: 2 })}>Next page</button>;
  }
  function StateReader() {
    const { page } = useAppState();
    return <output>{page}</output>;
  }

  render(<AppProvider><DispatchOnly /><StateReader /></AppProvider>);
  expect(dispatchRenders).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByText('2')).toBeInTheDocument();
  expect(dispatchRenders).toBe(1);
});

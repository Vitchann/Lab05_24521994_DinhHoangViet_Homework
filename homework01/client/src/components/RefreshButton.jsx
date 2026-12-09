import { memo } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';

// This dispatch-only consumer has no state subscription; memo also isolates parent renders.
export const RefreshButton = memo(function RefreshButton() {
  const dispatch = useAppDispatch();
  return <button className="refresh-button" type="button" onClick={() => dispatch({ type: 'load/retry' })}>
    <span aria-hidden="true">↻</span> Refresh archive
  </button>;
});

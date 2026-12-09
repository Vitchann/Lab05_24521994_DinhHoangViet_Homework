import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { endorseReel } from '../api/reels.js';

export function useEndorsement(id) {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const request = useRef(null);
  useEffect(() => () => {
    if (request.current) {
      request.current.abort();
      dispatch({ type: 'endorse/cancel', id });
    }
  }, [id, dispatch]);

  async function endorse() {
    if (request.current || state.endorsements[id]?.status === 'pending') return;
    const controller = new AbortController();
    request.current = controller;
    dispatch({ type: 'endorse/start', id });
    try {
      const reel = await endorseReel(id, controller.signal);
      if (!controller.signal.aborted) dispatch({ type: 'endorse/success', reel });
    } catch (error) {
      if (!controller.signal.aborted) dispatch({
        type: 'endorse/error', id, conflict: error.status === 409,
        message: error.status === 409 ? 'Your endorsement is already recorded.' :
          error.message || 'Endorsement failed. Please try again.'
      });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }
  return { endorse, feedback: state.endorsements[id] ?? { status: 'idle', message: '' } };
}

import { createContext, useContext, useEffect, useReducer } from 'react';
import { appReducer, initialState } from './appReducer.js';
import { fetchReels } from '../api/reels.js';

export const AppStateContext = createContext(null);
export const AppDispatchContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  useEffect(() => {
    const controller = new AbortController();
    dispatch({ type: 'load/start' });
    fetchReels(controller.signal).then(reels => {
      if (!controller.signal.aborted) dispatch({ type: 'load/success', reels });
    }).catch(error => {
      if (!controller.signal.aborted) dispatch({
        type: 'load/error', message: error.message || 'Unable to reach the API.'
      });
    });
    return () => controller.abort();
  }, [state.reloadToken]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.style.colorScheme = state.theme;
  }, [state.theme]);

  return <AppStateContext.Provider value={state}>
    <AppDispatchContext.Provider value={dispatch}>{children}</AppDispatchContext.Provider>
  </AppStateContext.Provider>;
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState requires AppProvider');
  return value;
}
export function useAppDispatch() {
  const value = useContext(AppDispatchContext);
  if (!value) throw new Error('useAppDispatch requires AppProvider');
  return value;
}

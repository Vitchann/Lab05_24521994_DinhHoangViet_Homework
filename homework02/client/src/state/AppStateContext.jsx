import { createContext, useContext, useReducer } from 'react';
import { appReducer, initialAppState } from './appReducer.js';

const AppStateContext = createContext(undefined);
const AppDispatchContext = createContext(undefined);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  return (
    <AppDispatchContext.Provider value={dispatch}>
      <AppStateContext.Provider value={state}>{children}</AppStateContext.Provider>
    </AppDispatchContext.Provider>
  );
}

export function useAppState() {
  const state = useContext(AppStateContext);
  if (state === undefined) throw new Error('useAppState must be used inside AppProvider.');
  return state;
}

export function useAppDispatch() {
  const dispatch = useContext(AppDispatchContext);
  if (dispatch === undefined) throw new Error('useAppDispatch must be used inside AppProvider.');
  return dispatch;
}

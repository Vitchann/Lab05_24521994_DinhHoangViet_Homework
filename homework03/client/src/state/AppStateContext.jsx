import { createContext, useContext, useMemo, useReducer } from 'react';
import { appReducer, initialState } from './appReducer.js';

const StateContext = createContext(undefined);
const DispatchContext = createContext(undefined);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  return <DispatchContext.Provider value={dispatch}><StateContext.Provider value={state}>{children}</StateContext.Provider></DispatchContext.Provider>;
}

export function useAppState() {
  const value = useContext(StateContext);
  if (value === undefined) throw new Error('useAppState must be used inside AppProvider.');
  return value;
}

export function useAppDispatch() {
  const value = useContext(DispatchContext);
  if (!value) throw new Error('useAppDispatch must be used inside AppProvider.');
  return value;
}

export function useActiveMessages() {
  const state = useAppState();
  return useMemo(() => state.messagesByRoom[state.activeRoomId] || [], [state.messagesByRoom, state.activeRoomId]);
}

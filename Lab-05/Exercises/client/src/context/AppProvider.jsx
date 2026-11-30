import { useEffect, useReducer } from 'react';
import { appReducer, initialState } from './appReducer';
import { AppDispatchContext, AppStateContext } from './appContext';

// This file exports only a component, so React Fast Refresh keeps working.
export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Sync the theme to the DOM (an external system) — the only effect in the provider.
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>{children}</AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}

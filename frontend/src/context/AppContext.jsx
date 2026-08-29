import { createContext, useContext } from 'react'
import { useAppState } from '../hooks/useAppState'

// ─── AppContext ───────────────────────────────────────────────────────────────
// Provides a single shared instance of useAppState to the whole component tree.
// Any component that needs shared state calls useApp() instead of useAppState().
//
// Future: when the real backend is connected, this context can be replaced
// with React Query / SWR / Zustand without changing any consuming components.

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const appState = useAppState()
  return (
    <AppContext.Provider value={appState}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}

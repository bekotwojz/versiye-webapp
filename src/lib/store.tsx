import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { friendlyError, watchCustomers } from './data'
import type { Customer } from './types'

interface CustomersState {
  customers: Customer[]
  loading: boolean
  error: string | null
}

const Ctx = createContext<CustomersState>({ customers: [], loading: true, error: null })

/** Tüm müşteriler bir kez canlı olarak dinlenir; liste, arama ve dashboard bunu paylaşır. */
export function CustomersProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CustomersState>({ customers: [], loading: true, error: null })

  useEffect(
    () =>
      watchCustomers(
        (customers) => setState({ customers, loading: false, error: null }),
        (e) => setState((s) => ({ ...s, loading: false, error: friendlyError(e) })),
      ),
    [],
  )

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}

export const useCustomers = () => useContext(Ctx)

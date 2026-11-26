import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import { Lock } from './components/Lock'
import { Layout } from './components/Layout'
import { CustomersProvider } from './lib/store'
import { ToastProvider } from './components/Toast'
import { Dashboard } from './pages/Dashboard'
import { Customers } from './pages/Customers'
import { CustomerDetail } from './pages/CustomerDetail'
import { Transactions } from './pages/Transactions'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Lock>
      <ToastProvider>
        <CustomersProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="musteriler" element={<Customers />} />
                <Route path="musteriler/:id" element={<CustomerDetail />} />
                <Route path="islemler" element={<Transactions />} />
                <Route path="raporlar" element={<Reports />} />
                <Route path="ayarlar" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CustomersProvider>
      </ToastProvider>
    </Lock>
  </StrictMode>,
)

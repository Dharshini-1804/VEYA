import { Outlet } from 'react-router-dom'
import { WorkspaceSessionNotice } from '../components/WorkspaceSessionNotice'
import { useAuth } from '../context/useAuth'
import { ApiRoleMismatch } from '../components/ApiRoleMismatch'
import { CustomerStoreProvider } from '../context/CustomerStoreProvider'
import { useCustomerStore } from '../context/useCustomerStore'
import { useLanguage } from '../i18n/useLanguage'
import CustomerNav from '../components/customer/CustomerNav'
import '../styles/customer.css'

function CustomerWorkspace() {
  const { storageError } = useCustomerStore()
  const { t } = useLanguage()
  const { user } = useAuth()

  if (user && user.role !== 'customer') {
    return <ApiRoleMismatch expectedRole="customer" />
  }

  return (
    <div className="customer-area">
      <CustomerNav />
      <div className="customer-demo-notice">
        <span className="customer-demo-notice__dot" />
        <WorkspaceSessionNotice
          previewMessage={t('browserDemoNotice')}
          role="customer"
        />
      </div>
      {storageError && (
        <div className="customer-storage-error" role="alert">
          <strong>{t('storageUnavailable')}</strong>
          <span>{storageError}</span>
        </div>
      )}
      <main className="customer-main">
        <Outlet />
      </main>
      <footer className="customer-footer">
        <span>{user ? 'VEYA customer account' : 'VEYA customer demo'}</span>
        <span>
          {user
            ? 'Authenticated account data · Payment processing is not configured'
            : 'Local browser data only · No live purchases'}
        </span>
      </footer>
    </div>
  )
}

function CustomerLayout() {
  return (
    <CustomerStoreProvider>
      <CustomerWorkspace />
    </CustomerStoreProvider>
  )
}

export default CustomerLayout

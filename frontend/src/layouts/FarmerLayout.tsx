import { Outlet } from 'react-router-dom'
import FarmerNav from '../components/farmer/FarmerNav'
import { ApiRoleMismatch } from '../components/ApiRoleMismatch'
import { WorkspaceSessionNotice } from '../components/WorkspaceSessionNotice'
import { FarmerStoreProvider } from '../context/FarmerStoreProvider'
import { useAuth } from '../context/useAuth'
import { useFarmerStore } from '../context/useFarmerStore'
import { useLanguage } from '../i18n/useLanguage'
import '../styles/farmer.css'

function FarmerWorkspace() {
  const { storageError } = useFarmerStore()
  const { t } = useLanguage()
  const { user } = useAuth()

  if (user && user.role !== 'farmer') {
    return <ApiRoleMismatch expectedRole="farmer" />
  }

  return (
    <div className="farmer-area">
      <FarmerNav />
      <div className="farmer-demo-notice">
        <span className="customer-demo-notice__dot" />
        <WorkspaceSessionNotice
          previewMessage={t('farmerDemoNotice')}
          role="farmer"
        />
      </div>
      {storageError && (
        <div className="customer-storage-error" role="alert">
          <strong>{t('farmerStorageUnavailable')}</strong>
          <span>{storageError}</span>
        </div>
      )}
      <main className="farmer-main">
        <Outlet />
      </main>
      <footer className="customer-footer">
        <span>{user ? 'VEYA farmer account' : 'VEYA farmer demo'}</span>
        <span>
          {user
            ? 'Authenticated farmer data · Payment processing is not configured'
            : 'Local browser data only · No live listings or orders'}
        </span>
      </footer>
    </div>
  )
}

function FarmerLayout() {
  return (
    <FarmerStoreProvider>
      <FarmerWorkspace />
    </FarmerStoreProvider>
  )
}

export default FarmerLayout

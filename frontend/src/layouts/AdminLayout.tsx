import { Outlet } from 'react-router-dom'
import AdminNav from '../components/admin/AdminNav'
import { ApiRoleMismatch } from '../components/ApiRoleMismatch'
import { WorkspaceSessionNotice } from '../components/WorkspaceSessionNotice'
import { AdminStoreProvider } from '../context/AdminStoreProvider'
import { useAuth } from '../context/useAuth'
import { useAdminStore } from '../context/useAdminStore'
import { useLanguage } from '../i18n/useLanguage'
import '../styles/admin.css'

function AdminWorkspace() {
  const { storageError } = useAdminStore()
  const { t } = useLanguage()
  const { user } = useAuth()

  if (user && user.role !== 'admin') {
    return <ApiRoleMismatch expectedRole="admin" />
  }

  return (
    <div className="admin-area">
      <AdminNav />
      <div className="admin-demo-notice" role="note">
        <span className="customer-demo-notice__dot" />
        <WorkspaceSessionNotice
          previewMessage={t('adminDemoNotice')}
          role="admin"
        />
      </div>
      {storageError && (
        <div className="customer-storage-error" role="alert">
          <strong>{t('adminStorageUnavailable')}</strong>
          <span>{storageError}</span>
        </div>
      )}
      <main className="admin-main">
        <Outlet />
      </main>
      <footer className="customer-footer">
        <span>{user ? 'VEYA administrator account' : 'VEYA admin preview'}</span>
        <span>
          {user
            ? 'Protected administrator APIs · Review account actions carefully'
            : 'Fictional records only · Not a protected admin account'}
        </span>
      </footer>
    </div>
  )
}

function AdminLayout() {
  return (
    <AdminStoreProvider>
      <AdminWorkspace />
    </AdminStoreProvider>
  )
}

export default AdminLayout

import { useEffect, useMemo, useState } from 'react'
import AdminPageTitle from '../../components/admin/AdminPageTitle'
import { useAuth } from '../../context/useAuth'
import { useAdminStore } from '../../context/useAdminStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiAdminUser } from '../../services/apiTypes'

function ManageFarmersPage() {
  const { user } = useAuth()
  return user?.role === 'admin'
    ? <LiveManageFarmersPage />
    : <DemoManageFarmersPage />
}

function DemoManageFarmersPage() {
  const { store, storageError, updateStore } = useAdminStore()
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const farmers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return store.farmers.filter((farmer) =>
      `${farmer.id} ${farmer.displayLabel} ${farmer.area}`
        .toLowerCase()
        .includes(normalizedQuery),
    )
  }, [query, store.farmers])

  function setStatus(id: string, verificationStatus: 'review' | 'verified' | 'paused') {
    const saved = updateStore((current) => ({
      ...current,
      farmers: current.farmers.map((farmer) =>
        farmer.id === id ? { ...farmer, verificationStatus } : farmer,
      ),
    }))
    setMessage(saved ? 'Demo farmer status updated locally.' : 'Status was not saved.')
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Fictional demo farm profiles only. Verification actions are previews and do not verify a real farmer."
        title="Manage demo farmers"
      />
      <div className="admin-toolbar">
        <input
          aria-label="Search demo farmers"
          className="admin-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search demo farm or area"
          type="search"
          value={query}
        />
        <span className="admin-muted">{farmers.length} matching demo records</span>
      </div>
      {farmers.length === 0 ? (
        <div className="admin-empty">No demo farmers match this search.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Demo ID</th>
                <th>Farm label</th>
                <th>Area</th>
                <th>Sample listings</th>
                <th>Demo status</th>
                <th>Preview action</th>
              </tr>
            </thead>
            <tbody>
              {farmers.map((farmer) => (
                <tr key={farmer.id}>
                  <td>{farmer.id}</td>
                  <td>{farmer.displayLabel}</td>
                  <td>{farmer.area}</td>
                  <td>{farmer.productCount}</td>
                  <td>
                    <span
                      className={
                        farmer.verificationStatus === 'review'
                          ? 'admin-status admin-status--warning'
                          : farmer.verificationStatus === 'paused'
                            ? 'admin-status admin-status--muted'
                            : 'admin-status'
                      }
                    >
                      {t(
                        farmer.verificationStatus === 'review'
                          ? 'reviewStatus'
                          : farmer.verificationStatus === 'verified'
                            ? 'verifiedStatus'
                            : 'pausedStatus',
                      )}
                    </span>
                  </td>
                  <td>
                    <div className="admin-table__actions">
                      {farmer.verificationStatus === 'review' && (
                        <button
                          className="button button--primary"
                          disabled={Boolean(storageError)}
                          onClick={() => setStatus(farmer.id, 'verified')}
                          type="button"
                        >
                          {t('verify')}
                        </button>
                      )}
                      {farmer.verificationStatus !== 'paused' ? (
                        <button
                          className="button button--secondary"
                          disabled={Boolean(storageError)}
                          onClick={() => setStatus(farmer.id, 'paused')}
                          type="button"
                        >
                          {t('pause')}
                        </button>
                      ) : (
                        <button
                          className="button button--secondary"
                          disabled={Boolean(storageError)}
                          onClick={() => setStatus(farmer.id, 'verified')}
                          type="button"
                        >
                          {t('restore')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-notice" style={{ marginTop: '1rem' }}>
        These demo status changes do not review documents or affect public listings.
      </p>
      {message && <p className="admin-message" role="status">{message}</p>}
      {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
    </div>
  )
}

function LiveManageFarmersPage() {
  const { request } = useAuth()
  const [farmers, setFarmers] = useState<ApiAdminUser[]>([])
  const [query, setQuery] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busyUser, setBusyUser] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    request<ApiAdminUser[]>('/admin/users?role=farmer')
      .then((users) => {
        if (active) setFarmers(users)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Farmer accounts could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  const filteredFarmers = farmers.filter((farmer) =>
    `${farmer.id} ${farmer.email}`.toLowerCase().includes(query.trim().toLowerCase()),
  )

  async function toggleActive(farmer: ApiAdminUser) {
    setErrorMessage('')
    setBusyUser(farmer.id)
    try {
      const updated = await request<ApiAdminUser>(`/admin/users/${farmer.id}/active`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !farmer.is_active }),
      })
      setFarmers((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      )
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Farmer account status could not be changed.',
      )
    } finally {
      setBusyUser(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Farmer accounts loaded from the protected admin API. Account activation is not a document-verification workflow."
        title="Manage farmers"
      />
      <div className="admin-toolbar">
        <input
          aria-label="Search farmer accounts"
          className="admin-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search account ID or email"
          type="search"
          value={query}
        />
        <span className="admin-muted">{filteredFarmers.length} matching accounts</span>
      </div>
      {isLoading && <p role="status">Loading farmer accounts…</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      {!isLoading && !errorMessage && filteredFarmers.length === 0 && (
        <div className="admin-empty">No farmer accounts match this search.</div>
      )}
      {filteredFarmers.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Account ID</th><th>Email</th><th>Created</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {filteredFarmers.map((farmer) => (
                <tr key={farmer.id}>
                  <td>{farmer.id}</td>
                  <td>{farmer.email}</td>
                  <td>{new Date(farmer.created_at).toLocaleDateString()}</td>
                  <td>
                    <span className={farmer.is_active ? 'admin-status' : 'admin-status admin-status--warning'}>
                      {farmer.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="button button--secondary"
                      disabled={busyUser === farmer.id}
                      onClick={() => toggleActive(farmer)}
                      type="button"
                    >
                      {farmer.is_active ? 'Suspend' : 'Restore'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default ManageFarmersPage

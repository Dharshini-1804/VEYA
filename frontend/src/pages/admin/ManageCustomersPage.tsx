import { useMemo, useState } from 'react'
import { useEffect } from 'react'
import AdminPageTitle from '../../components/admin/AdminPageTitle'
import { useAuth } from '../../context/useAuth'
import { useAdminStore } from '../../context/useAdminStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiAdminUser } from '../../services/apiTypes'

function ManageCustomersPage() {
  const { user } = useAuth()
  return user?.role === 'admin'
    ? <LiveManageCustomersPage />
    : <DemoManageCustomersPage />
}

function DemoManageCustomersPage() {
  const { store, storageError, updateStore } = useAdminStore()
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const customers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return store.customers.filter((customer) =>
      `${customer.id} ${customer.displayLabel} ${customer.area}`
        .toLowerCase()
        .includes(normalizedQuery),
    )
  }, [query, store.customers])

  function toggleCustomer(id: string) {
    const saved = updateStore((current) => ({
      ...current,
      customers: current.customers.map((customer) =>
        customer.id === id
          ? {
              ...customer,
              accountStatus:
                customer.accountStatus === 'active' ? 'suspended' : 'active',
            }
          : customer,
      ),
    }))
    setMessage(
      saved
        ? 'Demo customer status updated in this browser.'
        : 'Customer status was not saved.',
    )
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Only anonymous fictional customer records are shown. Status controls affect this browser's preview data only."
        title="Manage demo customers"
      />
      <div className="admin-toolbar">
        <label>
          <span className="sr-only">Search demo customers</span>
          <input
            aria-label="Search demo customers"
            className="admin-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search demo ID or area"
            type="search"
            value={query}
          />
        </label>
        <span className="admin-muted">{customers.length} matching demo records</span>
      </div>
      {customers.length === 0 ? (
        <div className="admin-empty">No demo customers match this search.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Demo ID</th>
                <th>Label</th>
                <th>Area</th>
                <th>Sample orders</th>
                <th>Status</th>
                <th>Local action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.id}</td>
                  <td>{customer.displayLabel}</td>
                  <td>{customer.area}</td>
                  <td>{customer.orderCount}</td>
                  <td>
                    <span
                      className={
                        customer.accountStatus === 'active'
                          ? 'admin-status'
                          : 'admin-status admin-status--warning'
                      }
                    >
                      {t(
                        customer.accountStatus === 'active'
                          ? 'activeStatus'
                          : 'suspendedStatus',
                      )}
                    </span>
                  </td>
                  <td>
                    <button
                      className="button button--secondary"
                      disabled={Boolean(storageError)}
                      onClick={() => toggleCustomer(customer.id)}
                      type="button"
                    >
                      {t(customer.accountStatus === 'active' ? 'suspend' : 'restore')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-notice" style={{ marginTop: '1rem' }}>
        No names, email addresses, phone numbers, or customer accounts are connected.
      </p>
      {message && <p className="admin-message" role="status">{message}</p>}
      {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
    </div>
  )
}

function LiveManageCustomersPage() {
  const { request } = useAuth()
  const [customers, setCustomers] = useState<ApiAdminUser[]>([])
  const [query, setQuery] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busyUser, setBusyUser] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    request<ApiAdminUser[]>('/admin/users?role=customer')
      .then((users) => {
        if (active) setCustomers(users)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Customer accounts could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  const filteredCustomers = customers.filter((customer) =>
    `${customer.id} ${customer.email}`.toLowerCase().includes(query.trim().toLowerCase()),
  )

  async function toggleActive(customer: ApiAdminUser) {
    setErrorMessage('')
    setBusyUser(customer.id)
    try {
      const updated = await request<ApiAdminUser>(`/admin/users/${customer.id}/active`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !customer.is_active }),
      })
      setCustomers((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      )
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Customer account status could not be changed.',
      )
    } finally {
      setBusyUser(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Customer accounts loaded from the protected admin API. Only authorized administrators can change account status."
        title="Manage customers"
      />
      <div className="admin-toolbar">
        <label>
          <span className="sr-only">Search customer accounts</span>
          <input
            aria-label="Search customer accounts"
            className="admin-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search account ID or email"
            type="search"
            value={query}
          />
        </label>
        <span className="admin-muted">{filteredCustomers.length} matching accounts</span>
      </div>
      {isLoading && <p role="status">Loading customer accounts…</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      {!isLoading && !errorMessage && filteredCustomers.length === 0 && (
        <div className="admin-empty">No customer accounts match this search.</div>
      )}
      {filteredCustomers.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Account ID</th><th>Email</th><th>Created</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.id}</td>
                  <td>{customer.email}</td>
                  <td>{new Date(customer.created_at).toLocaleDateString()}</td>
                  <td>
                    <span className={customer.is_active ? 'admin-status' : 'admin-status admin-status--warning'}>
                      {customer.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="button button--secondary"
                      disabled={busyUser === customer.id}
                      onClick={() => toggleActive(customer)}
                      type="button"
                    >
                      {customer.is_active ? 'Suspend' : 'Restore'}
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

export default ManageCustomersPage

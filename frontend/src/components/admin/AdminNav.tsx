import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  PackageOpen,
  Store,
  UsersRound,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import BrandMark from '../BrandMark'
import LanguageSelector from '../LanguageSelector'
import { useLanguage } from '../../i18n/useLanguage'

const navigation = [
  { to: '/admin/dashboard', key: 'adminDashboard', icon: LayoutDashboard },
  { to: '/admin/customers', key: 'adminCustomers', icon: UsersRound },
  { to: '/admin/farmers', key: 'adminFarmers', icon: Store },
  { to: '/admin/products', key: 'adminProducts', icon: PackageOpen },
  { to: '/admin/orders', key: 'adminOrders', icon: ClipboardList },
  { to: '/admin/reports', key: 'adminReports', icon: BarChart3 },
] as const

function AdminNav() {
  const { t } = useLanguage()

  return (
    <header className="admin-header">
      <div className="admin-header__top">
        <Link aria-label="VEYA admin workspace home" className="brand" to="/admin/dashboard">
          <BrandMark className="brand__mark" />
          <span className="brand__name">VEYA</span>
          <span className="admin-header__role">{t('adminRoleLabel')}</span>
        </Link>
        <div className="admin-header__actions">
          <LanguageSelector />
          <Link className="customer-header__public-link" to="/">
            {t('backToPublicSite')}
          </Link>
        </div>
      </div>
      <nav aria-label={t('adminNavigation')} className="admin-nav">
        {navigation.map(({ icon: Icon, key, to }) => (
          <NavLink
            className={({ isActive }) =>
              `admin-nav__link${isActive ? ' admin-nav__link--active' : ''}`
            }
            end={to === '/admin/dashboard'}
            key={to}
            to={to}
          >
            <Icon aria-hidden="true" size={16} />
            <span>{t(key)}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

export default AdminNav

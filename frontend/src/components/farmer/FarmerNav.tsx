import {
  BadgeIndianRupee,
  BarChart3,
  Boxes,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  Leaf,
  PackageOpen,
  Plus,
  Sparkles,
  Sprout,
  UserRound,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import BrandMark from '../BrandMark'
import LanguageSelector from '../LanguageSelector'
import { useLanguage } from '../../i18n/useLanguage'

const navigation = [
  { to: '/farmer/dashboard', key: 'farmerDashboard', icon: LayoutDashboard },
  { to: '/farmer/products/new', key: 'addProduct', icon: Plus },
  { to: '/farmer/products', key: 'manageProducts', icon: PackageOpen },
  { to: '/farmer/stock', key: 'manageStock', icon: Boxes },
  { to: '/farmer/orders', key: 'manageOrders', icon: ClipboardList },
  { to: '/farmer/analytics', key: 'salesAnalytics', icon: BarChart3 },
  { to: '/farmer/assistant', key: 'aiAssistant', icon: Sparkles },
  { to: '/farmer/fair-price', key: 'fairPriceAssistant', icon: BadgeIndianRupee },
  { to: '/farmer/demand', key: 'demandForecasting', icon: Sprout },
  { to: '/farmer/surplus', key: 'surplusDetection', icon: Leaf },
  { to: '/farmer/profile', key: 'profile', icon: UserRound },
  { to: '/farmer/help', key: 'helpSupport', icon: CircleHelp },
] as const

function FarmerNav() {
  const { t } = useLanguage()

  return (
    <header className="farmer-header">
      <div className="farmer-header__top">
        <Link aria-label="VEYA farmer workspace home" className="brand" to="/farmer/dashboard">
          <BrandMark className="brand__mark" />
          <span className="brand__name">VEYA</span>
          <span className="farmer-header__role">{t('farmerRoleLabel')}</span>
        </Link>
        <div className="farmer-header__actions">
          <LanguageSelector />
          <Link className="customer-header__public-link" to="/">
            {t('backToPublicSite')}
          </Link>
        </div>
      </div>
      <nav aria-label={t('farmerNavigation')} className="farmer-nav">
        {navigation.map(({ icon: Icon, key, to }) => (
          <NavLink
            className={({ isActive }) =>
              `farmer-nav__link${isActive ? ' farmer-nav__link--active' : ''}`
            }
            end={to === '/farmer/dashboard'}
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

export default FarmerNav

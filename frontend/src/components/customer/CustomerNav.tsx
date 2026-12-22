import {
  CircleHelp,
  LayoutDashboard,
  MapPin,
  PackageOpen,
  ShoppingBasket,
  ShoppingCart,
  Tags,
  UserRound,
  Heart,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import BrandMark from '../BrandMark'
import LanguageSelector from '../LanguageSelector'
import { useLanguage } from '../../i18n/useLanguage'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useAuth } from '../../context/useAuth'

const navigation = [
  { to: '/customer/dashboard', key: 'customerDashboard', icon: LayoutDashboard },
  { to: '/customer/products', key: 'explore', icon: ShoppingBasket },
  { to: '/customer/categories', key: 'categories', icon: Tags },
  { to: '/customer/farmers', key: 'nearbyFarmers', icon: MapPin },
  { to: '/customer/wishlist', key: 'wishlist', icon: Heart },
  { to: '/customer/cart', key: 'cart', icon: ShoppingCart },
  { to: '/customer/orders', key: 'myOrders', icon: PackageOpen },
  { to: '/customer/profile', key: 'profile', icon: UserRound },
  { to: '/customer/help', key: 'helpSupport', icon: CircleHelp },
] as const

function CustomerNav() {
  const { t } = useLanguage()
  const { store } = useCustomerStore()
  const { user } = useAuth()

  return (
    <header className="customer-header">
      <div className="customer-header__top">
        <Link aria-label="VEYA customer workspace home" className="brand" to="/customer/dashboard">
          <BrandMark className="brand__mark" />
          <span className="brand__name">VEYA</span>
          <span className="customer-header__role">CUSTOMER</span>
        </Link>
        <div className="customer-header__actions">
          <LanguageSelector />
          <Link className="customer-header__public-link" to="/">
            {t('backToPublicSite')}
          </Link>
        </div>
      </div>
      <nav aria-label="Customer navigation" className="customer-nav">
        {navigation.map(({ icon: Icon, key, to }) => (
          <NavLink
            className={({ isActive }) =>
              `customer-nav__link${isActive ? ' customer-nav__link--active' : ''}`
            }
            end={to === '/customer/dashboard'}
            key={to}
            to={to}
          >
            <Icon aria-hidden="true" size={17} />
            <span>{t(key)}</span>
            {!user && key === 'cart' && store.cart.length > 0 && (
              <span className="customer-nav__count">
                {store.cart.reduce((total, item) => total + item.quantity, 0)}
              </span>
            )}
            {!user && key === 'wishlist' && store.wishlist.length > 0 && (
              <span className="customer-nav__count">
                {store.wishlist.length}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

export default CustomerNav

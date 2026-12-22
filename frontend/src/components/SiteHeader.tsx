import { useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import BrandMark from './BrandMark'
import LanguageSelector from './LanguageSelector'
import { useLanguage } from '../i18n/useLanguage'

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { t } = useLanguage()

  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <div className="demo-banner">
        <span className="demo-banner__dot" />
        <span>{t('demoBanner')}</span>
      </div>
      <header className="market-header">
        <div className="market-header__inner">
          <Link
            aria-label="VEYA home"
            className="brand"
            onClick={closeMenu}
            to="/"
          >
            <BrandMark className="brand__mark" />
            <span className="brand__name">VEYA</span>
          </Link>

          <button
            aria-controls="primary-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
            className="menu-toggle"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
            type="button"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <nav
            aria-label="Main navigation"
            className={`market-nav${menuOpen ? ' market-nav--open' : ''}`}
            id="primary-navigation"
          >
            <NavLink end onClick={closeMenu} to="/">
              {t('home')}
            </NavLink>
            <NavLink onClick={closeMenu} to="/products">
              {t('explore')}
            </NavLink>
            <NavLink onClick={closeMenu} to="/how-it-works">
              {t('howItWorks')}
            </NavLink>
            <NavLink onClick={closeMenu} to="/about">
              {t('about')}
            </NavLink>
            <NavLink onClick={closeMenu} to="/customer/dashboard">
              {t('customerDemo')}
            </NavLink>
            <div className="market-nav__mobile-actions">
              <Link className="market-nav__login" onClick={closeMenu} to="/login">
                {t('login')}
              </Link>
              <Link
                className="button button--primary"
                onClick={closeMenu}
                to="/register"
              >
                {t('joinVeya')}
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <LanguageSelector />
            </div>
          </nav>

          <div className="market-header__actions">
            <LanguageSelector />
            <Link className="market-header__login" to="/login">
              {t('login')}
            </Link>
            <Link className="button button--primary" to="/register">
              {t('joinVeya')}
              <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
        </div>
      </header>
    </>
  )
}

export default SiteHeader

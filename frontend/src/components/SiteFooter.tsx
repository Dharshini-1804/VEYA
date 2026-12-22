import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import BrandMark from './BrandMark'
import { useLanguage } from '../i18n/useLanguage'

function SiteFooter() {
  const { t } = useLanguage()

  return (
    <footer className="market-footer">
      <div className="market-footer__main">
        <div className="market-footer__brand">
          <Link aria-label="VEYA home" className="brand brand--light" to="/">
            <BrandMark className="brand__mark" />
            <span className="brand__name">VEYA</span>
          </Link>
          <p>{t('heroLabel')}</p>
          <span className="market-footer__slogan">
            Naduvula Yaarum Illa, Freshness-ku Ellai Illa!
          </span>
        </div>
        <div className="market-footer__column">
          <h2>Explore</h2>
          <Link to="/products">{t('explore')}</Link>
          <Link to="/how-it-works">{t('howItWorks')}</Link>
          <Link to="/about">{t('about')}</Link>
        </div>
        <div className="market-footer__column">
          <h2>Get started</h2>
          <Link to="/register/customer">{t('joinCustomer')}</Link>
          <Link to="/register/farmer">{t('joinFarmer')}</Link>
          <Link to="/customer/dashboard">{t('customerDemo')}</Link>
          <Link to="/login">{t('login')}</Link>
        </div>
        <div className="market-footer__note">
          <span className="market-footer__note-icon">
            <ArrowUpRight aria-hidden="true" size={18} />
          </span>
          <p>Good food travels better when we grow closer.</p>
        </div>
      </div>
      <div className="market-footer__bottom">
        <span>© VEYA</span>
        <span>Public preview · Demo listings are clearly marked</span>
      </div>
    </footer>
  )
}

export default SiteFooter

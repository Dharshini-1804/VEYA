import { ArrowRight, ShoppingBasket, Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { useLanguage } from '../i18n/useLanguage'

function RegisterPage() {
  const { t } = useLanguage()

  return (
    <div className="page-content auth-page">
      <PageIntro
        description="Choose the experience that fits you. Registration creates an account through the configured VEYA API."
        eyebrow="Join the community"
        title="VEYA has room for everyone."
      />
      <div className="registration-choices">
        <article className="registration-choice">
          <span className="registration-choice__icon">
            <ShoppingBasket aria-hidden="true" size={24} />
          </span>
          <p className="eyebrow">{t('howCustomersStart')}</p>
          <h2>{t('customerRole')}</h2>
          <p>
            Explore seasonal produce and learn where each sample listing comes
            from.
          </p>
          <Link className="button button--primary" to="/register/customer">
            {t('joinCustomer')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </article>
        <article className="registration-choice registration-choice--warm">
          <span className="registration-choice__icon">
            <Sprout aria-hidden="true" size={24} />
          </span>
          <p className="eyebrow">{t('howFarmersStart')}</p>
          <h2>{t('farmerRole')}</h2>
          <p>
            Prepare a farm profile and share what you grow directly with nearby
            customers.
          </p>
          <Link className="button button--primary" to="/register/farmer">
            {t('joinFarmer')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </article>
      </div>
      <p className="auth-switch">
        Already have an account? <Link to="/login">{t('login')}</Link>
      </p>
    </div>
  )
}

export default RegisterPage

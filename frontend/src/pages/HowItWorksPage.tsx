import { ArrowRight, Check, CircleHelp, Leaf, MapPin, Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { useLanguage } from '../i18n/useLanguage'

function HowItWorksPage() {
  const { t } = useLanguage()

  return (
    <div className="page-content">
      <PageIntro
        description="A clear path from a farmer's harvest to a customer's kitchen. Account-backed listings, inventory, and unpaid order records are connected; payment processing is not configured."
        eyebrow="A more direct way"
        title="Good food should have a shorter journey."
      />

      <section className="how-steps" aria-label="How the VEYA marketplace works">
        <article className="how-step">
          <span className="how-step__icon">
            <Sprout aria-hidden="true" size={23} />
          </span>
          <span className="how-step__number">01</span>
          <h2>Farmers list what is ready</h2>
          <p>
            Farmers create a profile, add produce, set a price, and update
            available quantities.
          </p>
        </article>
        <article className="how-step">
          <span className="how-step__icon">
            <MapPin aria-hidden="true" size={23} />
          </span>
          <span className="how-step__number">02</span>
          <h2>Customers discover nearby</h2>
          <p>
            Customers explore listings by location, category, and price, then
            learn who grew their food.
          </p>
        </article>
        <article className="how-step">
          <span className="how-step__icon">
            <Leaf aria-hidden="true" size={23} />
          </span>
          <span className="how-step__number">03</span>
          <h2>Produce finds a home</h2>
          <p>
            Customers can create an order record and reserve stock. Payment is
            not processed, and farmers are not notified until those services
            are configured.
          </p>
        </article>
      </section>

      <section className="roles-panel">
        <div className="roles-panel__heading">
          <p className="eyebrow">Choose your path</p>
          <h2>Start where you are.</h2>
        </div>
        <div className="roles-panel__cards">
          <article className="role-card">
            <p className="role-card__kicker">{t('howCustomersStart')}</p>
            <h3>Find fresh food nearby.</h3>
            <ul>
              <li><Check aria-hidden="true" size={17} />Browse sample local produce</li>
              <li><Check aria-hidden="true" size={17} />Compare seller-set prices</li>
              <li><Check aria-hidden="true" size={17} />See where a listing comes from</li>
            </ul>
            <Link className="button button--primary" to="/products">
              {t('browseProduce')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </article>
          <article className="role-card role-card--warm">
            <p className="role-card__kicker">{t('howFarmersStart')}</p>
            <h3>Bring your harvest to the neighbourhood.</h3>
            <ul>
              <li><Check aria-hidden="true" size={17} />Set up a farm profile</li>
              <li><Check aria-hidden="true" size={17} />List produce and available stock</li>
              <li><Check aria-hidden="true" size={17} />Use available farmer decision-support tools</li>
            </ul>
            <Link className="button button--primary" to="/register/farmer">
              {t('joinFarmer')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </article>
        </div>
      </section>

      <aside className="setup-notice setup-notice--wide">
        <CircleHelp aria-hidden="true" size={20} />
        <span>
          <strong>Know what is connected.</strong> Signed-in accounts can manage
          listings and order records. Checkout does not process payment, and
          public catalog listings are fictional demo data.
        </span>
      </aside>
    </div>
  )
}

export default HowItWorksPage

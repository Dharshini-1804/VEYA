import { ArrowRight, CircleHelp } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useLanguage } from '../../i18n/useLanguage'

function CustomerHelpPage() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const isLiveAccount = user?.role === 'customer'

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Answers for your VEYA customer workspace. Live support services are not configured."
        title={t('helpSupport')}
      />
      <div className="customer-help-layout">
        <section className="customer-faq">
          <h2>Common questions</h2>
          <details>
            <summary>Are these listings from real farmers?</summary>
            <p>
              {isLiveAccount
                ? 'Your signed-in catalog uses listings and stock recorded in VEYA. Public sample listings are fictional.'
                : 'No. The public catalog, farms, prices, and quantities shown in this preview are sample data.'}
            </p>
          </details>
          <details>
            <summary>Can I place a real order or make a payment?</summary>
            <p>
              {isLiveAccount
                ? 'Checkout creates an unpaid VEYA order and reserves stock. No payment is processed and no farmer is notified.'
                : 'Checkout creates a local demo record only. No farmer receives an order and no payment is processed.'}
            </p>
          </details>
          <details>
            <summary>Where is my cart and profile saved?</summary>
            <p>
              {isLiveAccount
                ? 'Your cart, wishlist, and profile are saved to your VEYA account through the API.'
                : "Your demo cart, wishlist, and profile are stored in this browser's local storage. They are not sent to a server."}
            </p>
          </details>
          <details>
            <summary>Does VEYA know my location?</summary>
            <p>
              {isLiveAccount
                ? 'VEYA recommendations use location text on listings, not your device location or geographic distance.'
                : 'No. Nearby farmer cards use fictional sample locations; device location is not requested or collected.'}
            </p>
          </details>
        </section>
        <aside className="customer-help-card">
          <span><CircleHelp aria-hidden="true" size={23} /></span>
          <h2>Need more help?</h2>
          <p>
            Live customer support is not configured. You can review how VEYA
            works and what is currently available.
          </p>
          <Link className="button button--primary" to="/how-it-works">
            How VEYA works <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </aside>
      </div>
    </div>
  )
}

export default CustomerHelpPage

import { Link } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'

function FarmerHelpPage() {
  const { user } = useAuth()
  const isLiveAccount = user?.role === 'farmer'

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Guidance for your VEYA farmer workspace. Live support is not configured."
        title="Help and support"
      />
      <div className="farmer-card-grid">
        <section className="farmer-card">
          <h2>Will customers see my changes?</h2>
          <p>
            {isLiveAccount
              ? 'Your products, stock, and farm profile are saved to the VEYA API. Customers can see active listings; payment and farmer notifications are not configured.'
              : 'No. Listings, stock, profile changes, and order status in this preview are saved only in this browser.'}
          </p>
        </section>
        <section className="farmer-card">
          <h2>Are sample orders real?</h2>
          <p>
            {isLiveAccount
              ? 'Your account orders come from the VEYA API. Checkout does not process payment or notify farmers; status changes do not arrange delivery.'
              : 'No. They use anonymous demo labels. Status changes do not contact customers or arrange delivery.'}
          </p>
        </section>
        <section className="farmer-card">
          <h2>Are the price tools AI?</h2>
          <p>
            {isLiveAccount
              ? 'The signed-in tools call VEYA APIs. They use available listing, stock, and paid, delivered order data; they do not use external market feeds and may report insufficient data.'
              : 'The anonymous preview shows sample calculations only. Signed-in farmer tools use VEYA APIs and available listing, stock, and order data.'}
          </p>
          <Link className="text-link" to="/farmer/assistant">View farmer tools</Link>
        </section>
        <section className="farmer-card">
          <h2>Need the public overview?</h2>
          <p>Read how VEYA connects customers and farmers.</p>
          <Link className="text-link" to="/how-it-works">How VEYA works</Link>
        </section>
      </div>
    </div>
  )
}

export default FarmerHelpPage

import { ArrowRight, BadgeIndianRupee, ChartNoAxesColumn, Leaf } from 'lucide-react'
import { Link } from 'react-router-dom'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'

const tools = [
  {
    to: '/farmer/fair-price',
    title: 'Fair price helper',
    description: 'Estimate from comparable VEYA listings and paid, delivered sales where data allows.',
    icon: BadgeIndianRupee,
  },
  {
    to: '/farmer/demand',
    title: 'Demand overview',
    description: 'Forecast from your recorded sales when enough history is available.',
    icon: ChartNoAxesColumn,
  },
  {
    to: '/farmer/surplus',
    title: 'Stock review',
    description: 'Review inventory coverage against your recorded sales to spot items to check.',
    icon: Leaf,
  },
]

function FarmerAssistantPage() {
  const { user } = useAuth()
  const live = user?.role === 'farmer'

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description={
          live
            ? 'A single place for authenticated VEYA decision-support tools.'
            : 'A single place for the farmer decision-support previews.'
        }
        title="Farmer assistant"
      />
      <div className="farmer-alert" role="note">
        {live
          ? 'These tools use your VEYA account data. Limited history may result in an insufficient-data response; no external market feed is connected.'
          : 'Sign in as a farmer to use the authenticated VEYA decision-support APIs. Anonymous access shows clearly labelled browser previews.'}
      </div>
      <div className="farmer-card-grid" style={{ marginTop: '1rem' }}>
        {tools.map(({ description, icon: Icon, title, to }) => (
          <article className="farmer-card" key={to}>
            <Icon aria-hidden="true" color="#315C38" size={22} />
            <h2>{title}</h2>
            <p>{description}</p>
            <Link className="text-link" to={to}>
              Open tool <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </article>
        ))}
      </div>
    </div>
  )
}

export default FarmerAssistantPage

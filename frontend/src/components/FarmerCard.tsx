import { MapPin } from 'lucide-react'
import type { DemoFarmer } from '../types/marketplace'
import DemoBadge from './DemoBadge'

type FarmerCardProps = {
  farmer: DemoFarmer
}

function FarmerCard({ farmer }: FarmerCardProps) {
  return (
    <article className="farmer-card">
      <div className="farmer-card__image">
        <img
          alt={`${farmer.farmName}, sample farm`}
          decoding="async"
          height="620"
          loading="lazy"
          src={farmer.imageUrl}
          width="900"
        />
        <DemoBadge />
      </div>
      <div className="farmer-card__body">
        <p className="farmer-card__focus">{farmer.focus}</p>
        <h3>{farmer.farmName}</h3>
        <p className="farmer-card__location">
          <MapPin aria-hidden="true" size={14} />
          {farmer.location}
        </p>
      </div>
    </article>
  )
}

export default FarmerCard

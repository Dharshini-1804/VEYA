import type { ReactNode } from 'react'
import { useAuth } from '../../context/useAuth'

type FarmerPageTitleProps = {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}

function FarmerPageTitle({
  action,
  description,
  eyebrow,
  title,
}: FarmerPageTitleProps) {
  const { user } = useAuth()
  return (
    <div className="farmer-page-title">
      <div>
        <p className="eyebrow">
          {eyebrow ?? (user?.role === 'farmer' ? 'VEYA farmer account' : 'VEYA farmer demo')}
        </p>
        <h1>{title}</h1>
        {description && <p className="farmer-page-title__description">{description}</p>}
      </div>
      {action && <div className="farmer-page-title__action">{action}</div>}
    </div>
  )
}

export default FarmerPageTitle

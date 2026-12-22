import type { ReactNode } from 'react'
import { useAuth } from '../../context/useAuth'

type CustomerPageTitleProps = {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}

function CustomerPageTitle({
  action,
  description,
  eyebrow,
  title,
}: CustomerPageTitleProps) {
  const { user } = useAuth()
  return (
    <div className="customer-page-title">
      <div>
        <p className="eyebrow">
          {eyebrow ?? (user?.role === 'customer' ? 'VEYA customer account' : 'VEYA customer demo')}
        </p>
        <h1>{title}</h1>
        {description && <p className="customer-page-title__description">{description}</p>}
      </div>
      {action && <div className="customer-page-title__action">{action}</div>}
    </div>
  )
}

export default CustomerPageTitle

import type { ReactNode } from 'react'

type CustomerEmptyStateProps = {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
}

function CustomerEmptyState({
  action,
  description,
  icon,
  title,
}: CustomerEmptyStateProps) {
  return (
    <div className="customer-empty-state">
      {icon && <span className="customer-empty-state__icon">{icon}</span>}
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  )
}

export default CustomerEmptyState

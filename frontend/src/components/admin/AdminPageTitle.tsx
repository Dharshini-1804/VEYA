import type { ReactNode } from 'react'
import { useAuth } from '../../context/useAuth'

type AdminPageTitleProps = {
  title: string
  description?: string
  action?: ReactNode
}

function AdminPageTitle({ action, description, title }: AdminPageTitleProps) {
  const { user } = useAuth()
  return (
    <div className="admin-page-title">
      <div>
        <p className="eyebrow">
          {user?.role === 'admin' ? 'VEYA administrator account' : 'VEYA admin preview'}
        </p>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

export default AdminPageTitle

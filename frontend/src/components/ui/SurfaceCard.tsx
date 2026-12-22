import type { HTMLAttributes, ReactNode } from 'react'

type SurfaceCardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
}

function SurfaceCard({
  children,
  className = '',
  ...props
}: SurfaceCardProps) {
  return (
    <div className={`specimen-card ${className}`.trim()} {...props}>
      {children}
    </div>
  )
}

export default SurfaceCard

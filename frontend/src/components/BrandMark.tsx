type BrandMarkProps = {
  className?: string
}

function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 48 48"
    >
      <path
        d="M10.4 27.1C11 15.9 19.4 8.5 34.8 8.3c-.2 14.8-7.5 23.8-20.4 24.9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.7"
      />
      <path
        d="M13.2 33.2c5.4-6.1 11.6-11.9 19-17.5M13.2 33.2l-3.1 5.1m3.1-5.1 6.2 2.6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.7"
      />
      <circle cx="34.7" cy="8.3" r="3.1" fill="currentColor" />
      <circle cx="10.1" cy="38.4" r="2.5" fill="currentColor" />
    </svg>
  )
}

export default BrandMark

import houseUrl from '../assets/house-logo.svg'

export function HouseLogo({ size = 52, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src={houseUrl}
      width={size}
      height={size}
      alt=""
      draggable={false}
      className={`block shrink-0 ${className}`}
      style={{ borderRadius: 3 }}
    />
  )
}

export function BrandMark({ size = 52, className = '', wordmarkClass = 'hidden lg:block text-lg' }: { size?: number; className?: string; wordmarkClass?: string }) {
  return (
    <span className={`flex items-center gap-2.5 min-w-0 ${className}`}>
      <HouseLogo size={size} />
      <span className={`font-serif font-bold leading-tight text-ink ${wordmarkClass}`}>家務好溝通</span>
    </span>
  )
}

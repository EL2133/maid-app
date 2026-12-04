import type { SVGProps } from 'react'

const stroke = {
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
}

function Svg({ children, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="1.15em" height="1.15em" aria-hidden {...rest}>
      {children}
    </svg>
  )
}

/** Calendar page with a short day mark */
export function IconToday(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <rect x="4.5" y="6.25" width="15" height="13.5" {...stroke} />
      <path d="M4.5 10.25h15" {...stroke} />
      <path d="M8 4.5v3.5M16 4.5v3.5" {...stroke} />
      <path d="M9 15.25h3" {...stroke} />
    </Svg>
  )
}

/** Stacked sheets */
export function IconLibrary(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <rect x="5.5" y="7.5" width="11.5" height="12" {...stroke} />
      <path d="M8 7.5V5.5h11.5V17.5h-2.5" {...stroke} />
    </Svg>
  )
}

/** Simple clock */
export function IconSchedule(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="13" r="7.25" {...stroke} />
      <path d="M12 9.75v3.4l2.6 1.5" {...stroke} />
    </Svg>
  )
}

/** Simple bust */
export function IconMe(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.1" {...stroke} />
      <path d="M5.5 19.5c.35-3.7 2.95-5.7 6.5-5.7s6.15 2 6.5 5.7" {...stroke} />
    </Svg>
  )
}

/** Circular arrows for refreshing an invite code */
export function IconRefresh(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" {...stroke} />
      <path d="M19.5 5.5v4.2h-4.2" {...stroke} />
    </Svg>
  )
}

const ICONS = {
  today: IconToday,
  tasks: IconLibrary,
  schedule: IconSchedule,
  me: IconMe,
  library: IconLibrary,
} as const

export type NavIconKey = keyof typeof ICONS

export function NavIcon({ name, className = '' }: { name: string; className?: string }) {
  const Cmp = ICONS[name as NavIconKey] ?? IconToday
  return <Cmp className={className} />
}

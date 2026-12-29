import Link from 'next/link'

const ROUTES = [
  { href: '/home-1', label: 'Current' },
  { href: '/home-2', label: '3D particles' },
  { href: '/home-3', label: 'Private introduction' },
  { href: '/home-4', label: 'Match line' },
  { href: '/home-5', label: 'Briefing in motion' },
  { href: '/home-6', label: 'Out of the noise' },
  { href: '/home-7', label: 'The Private Introduction' },
]

export function VariantSwitcher({ current }: { current: number }) {
  const index = ROUTES.findIndex((route) => route.href === `/home-${current}`)
  const previous = index > 0 ? ROUTES[index - 1] : null
  const next = index >= 0 && index < ROUTES.length - 1 ? ROUTES[index + 1] : null

  const linkClass =
    'rounded-full px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white'

  return (
    <nav
      aria-label="Landing variant switcher"
      className="fixed bottom-4 right-4 z-[60] flex items-center gap-1 rounded-full border border-white/20 bg-black/55 p-1 shadow-lg backdrop-blur-md"
    >
      {previous ? (
        <Link href={previous.href} className={linkClass} aria-label={`Previous: ${previous.label}`}>
          ← Prev
        </Link>
      ) : (
        <span className="px-3 py-1.5 text-xs font-medium text-white/35" aria-hidden="true">
          ← Prev
        </span>
      )}
      <Link href="/home-options" className={linkClass}>
        All options
      </Link>
      {next ? (
        <Link href={next.href} className={linkClass} aria-label={`Next: ${next.label}`}>
          Next →
        </Link>
      ) : (
        <span className="px-3 py-1.5 text-xs font-medium text-white/35" aria-hidden="true">
          Next →
        </span>
      )}
    </nav>
  )
}

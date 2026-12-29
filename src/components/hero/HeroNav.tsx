import Image from 'next/image'

const LINKS = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: '10X Path', href: '#10x-path' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Stories', href: '#stories' },
]

export function HeroNav() {
  return (
    <header className="fixed inset-x-0 top-0 z-30">
      <div className="mx-auto max-w-7xl px-3 pt-3 sm:px-6 sm:pt-4">
        <nav
          aria-label="Primary"
          data-nav
          className="flex h-[60px] items-center justify-between rounded-full border border-[#0B1320]/10 bg-white/60 px-4 shadow-[0_10px_40px_-18px_rgba(11,19,32,0.35)] backdrop-blur-xl sm:px-6"
        >
          <a href="#top" className="flex items-center gap-2" aria-label="Hi10xHub home">
            <Image src="/brand/logo.svg" alt="Hi10xHub" width={132} height={34} priority />
          </a>

          <div className="hidden items-center gap-8 md:flex">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#4A5A6F] transition-colors hover:text-[#0B1320] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0077B6]"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#apply"
              className="inline-flex min-h-11 items-center rounded-full bg-[#A50D13] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C4161F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6]"
            >
              Apply
            </a>
            <button
              type="button"
              aria-label="Open menu"
              className="grid h-11 w-11 place-items-center rounded-full border border-[#0B1320]/10 bg-white/70 md:hidden"
            >
              <span className="flex flex-col gap-1.5" aria-hidden="true">
                <span className="block h-0.5 w-5 bg-[#0B1320]" />
                <span className="block h-0.5 w-5 bg-[#0B1320]" />
                <span className="block h-0.5 w-5 bg-[#0B1320]" />
              </span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  )
}

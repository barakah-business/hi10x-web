import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Hi10xHub landing options',
  robots: { index: false, follow: false },
}

const OPTIONS = [
  { href: '/home-1', name: 'Current', description: 'The existing landing page hero.' },
  { href: '/home-2', name: '3D particles', description: 'Scattered contacts organise into matches, then form 10X.' },
  { href: '/home-3', name: 'Private introduction', description: 'Industry tabs reveal match cards in a 3D crowd.' },
  { href: '/home-4', name: 'Match line', description: 'WhatsApp chat beside the seven-stage matching path.' },
  { href: '/home-5', name: 'Briefing in motion', description: '3D core and cards orbiting a WhatsApp phone briefing.' },
  { href: '/home-6', name: 'Out of the noise', description: 'Noise clears into focus: sun, moon and match cards.' },
  { href: '/home-7', name: 'The Private Introduction', description: 'Scroll-driven thread story: noise fans out, braids into one thread, and resolves into a WhatsApp briefing.' },
]

export default function HomeOptionsPage() {
  return (
    <main className="min-h-[100svh] bg-[#F8FAFC] px-6 py-16 text-[#0B1320] md:px-12">
      <div className="mx-auto max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#0077B6]">Hi10xHub</p>
        <h1 className="mt-3 font-[family-name:var(--font-sora)] text-4xl font-semibold tracking-[-0.02em]">
          Landing page options
        </h1>
        <p className="mt-4 max-w-xl leading-relaxed text-[#4A5A6F]">
          Seven hero variants to compare. Open each link, then use the switcher on the page to move
          between them.
        </p>
        <ul className="mt-10 divide-y divide-[#0B1320]/10 border-y border-[#0B1320]/10">
          {OPTIONS.map((option, index) => (
            <li key={option.href}>
              <Link
                href={option.href}
                className="group flex items-baseline gap-4 py-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0077B6]"
              >
                <span className="font-mono text-xs text-[#0077B6]">0{index + 1}</span>
                <span className="min-w-0">
                  <span className="block text-lg font-semibold group-hover:underline">
                    {option.name}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-[#4A5A6F]">
                    {option.description}
                  </span>
                  <span className="mt-1 block font-mono text-xs text-[#4A5A6F]">{option.href}</span>
                </span>
                <span aria-hidden="true" className="ml-auto text-[#4A5A6F]">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

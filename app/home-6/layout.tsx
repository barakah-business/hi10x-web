import type { Metadata } from 'next'
import { Manrope } from 'next/font/google'
import type { ReactNode } from 'react'
import { VariantSwitcher } from '../../src/components/variants/VariantSwitcher'

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-variant',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Hi10xHub | Out of the noise',
  robots: { index: false, follow: false },
}

export default function Home6Layout({ children }: { children: ReactNode }) {
  return (
    <div className={manrope.variable}>
      {children}
      <VariantSwitcher current={6} />
    </div>
  )
}

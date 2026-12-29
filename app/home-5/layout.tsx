import type { Metadata } from 'next'
import { Montserrat } from 'next/font/google'
import type { ReactNode } from 'react'
import { VariantSwitcher } from '../../src/components/variants/VariantSwitcher'

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-variant',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Hi10xHub | Introductions worth your time',
  robots: { index: false, follow: false },
}

export default function Home5Layout({ children }: { children: ReactNode }) {
  return (
    <div className={montserrat.variable}>
      {children}
      <VariantSwitcher current={5} />
    </div>
  )
}

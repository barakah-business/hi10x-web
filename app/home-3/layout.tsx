import type { Metadata } from 'next'
import { Montserrat } from 'next/font/google'
import type { ReactNode } from 'react'
import { VariantSwitcher } from '../../src/components/variants/VariantSwitcher'

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-variant',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Hi10xHub | Meet your matches',
  robots: { index: false, follow: false },
}

export default function Home3Layout({ children }: { children: ReactNode }) {
  return (
    <div className={montserrat.variable}>
      {children}
      <VariantSwitcher current={3} />
    </div>
  )
}

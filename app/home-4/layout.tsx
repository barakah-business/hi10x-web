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
  title: 'Hi10xHub | How matching works',
  robots: { index: false, follow: false },
}

export default function Home4Layout({ children }: { children: ReactNode }) {
  return (
    <div className={montserrat.variable}>
      {children}
      <VariantSwitcher current={4} />
    </div>
  )
}

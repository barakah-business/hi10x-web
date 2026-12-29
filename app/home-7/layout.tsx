import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import type { ReactNode } from 'react'
import { VariantSwitcher } from '../../src/components/variants/VariantSwitcher'

const geist = Geist({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-variant',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Hi10xHub | The Private Introduction',
  robots: { index: false, follow: false },
}

export default function Home7Layout({ children }: { children: ReactNode }) {
  return (
    <div className={geist.variable}>
      {children}
      <VariantSwitcher current={7} />
    </div>
  )
}

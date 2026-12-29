import { HeroSection } from '../../src/components/hero/HeroSection'
import { VariantSwitcher } from '../../src/components/variants/VariantSwitcher'

export default function Home1Page() {
  return (
    <>
      <HeroSection />
      <VariantSwitcher current={1} />
    </>
  )
}

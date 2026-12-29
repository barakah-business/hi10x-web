import { HeroSection } from '../src/components/hero/HeroSection'

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <section aria-label="Next section placeholder" className="bg-[#F8FAFC] px-6 py-24 md:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#0077B6]">10X Path</p>
          <h2 className="mt-4 max-w-2xl font-[family-name:var(--font-sora)] text-3xl font-semibold tracking-[-0.02em] text-[#0B1320] md:text-5xl">
            Every introduction, matched with intent.
          </h2>
        </div>
      </section>
    </main>
  )
}

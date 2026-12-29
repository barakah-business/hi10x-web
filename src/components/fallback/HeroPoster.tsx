/**
 * Static visual placeholder shown while the 3D canvas loads and for
 * reduced-motion users (scripts/poster.mjs also captures the final
 * scene to public/hero/poster-*.webp). Text content lives in HeroCopy,
 * so the poster is purely decorative.
 */
export function HeroPoster() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="absolute right-[8%] top-1/2 hidden -translate-y-1/2 md:block">
        <div className="relative grid h-72 w-72 place-items-center">
          <div className="absolute inset-0 rounded-full border border-[#0077B6]/15" />
          <div className="absolute inset-10 rounded-full border border-[#0B1320]/10" />
          <div className="absolute inset-20 rounded-full border border-[#00C2FF]/20" />
          <div className="h-36 w-10 rotate-45 rounded-2xl bg-[#0A1220] shadow-[0_24px_60px_-20px_rgba(11,19,32,0.55)]" />
          <div className="absolute h-36 w-10 -rotate-45 rounded-2xl bg-[#0A1220] shadow-[0_24px_60px_-20px_rgba(11,19,32,0.55)]" />
          <div className="absolute h-20 w-5 rotate-45 rounded-xl bg-[#00C2FF]/80 blur-[1px]" />
        </div>
      </div>
    </div>
  )
}

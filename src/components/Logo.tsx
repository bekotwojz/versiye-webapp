/** Uygulama logosu: defter simgesi (public/favicon.svg ile aynı çizim). */
export function Logo({ className = 'h-8 w-8' }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" aria-hidden className={className} />
}

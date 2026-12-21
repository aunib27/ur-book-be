// The Ur Book Be logo files live in /public (logo.svg, logo-icon.svg,
// logo-tagline.svg). The name inside them is drawn as outlines, so it looks
// the same everywhere. Plain <img> is used on purpose: SVGs don't need
// next/image optimisation.
//
// Put a logo inside a link that has an aria-label, or give it alt text: an
// image with alt="" is decorative and adds nothing for screen readers.

/** Full logo: glasses on books + "Ur Book Be". Set the size with classes such as "h-8 w-auto". */
export function Logo({ className = "h-8 w-auto", alt = "Ur Book Be" }: { className?: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" alt={alt} width={502} height={84} className={className} />;
}

/** The same logo with "A READING JOURNAL" underneath (landing page). */
export function LogoWithTagline({ className = "h-14 w-auto", alt = "Ur Book Be, a reading journal" }: { className?: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-tagline.svg" alt={alt} width={502} height={84} className={className} />;
}

/** Icon only (glasses on books). Decorative by default. */
export function LogoIcon({ className = "h-9 w-auto", alt = "" }: { className?: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-icon.svg" alt={alt} width={86} height={84} className={className} />;
}

import { PillLink } from "./pill-link";
import { ShelfIllustration } from "./shelf-illustration";

export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="grid items-center gap-12 pt-8 pb-16 sm:pt-12 lg:grid-cols-2 lg:gap-12 lg:pt-14 lg:pb-24">
      <div className="min-w-0">
        <p className="mb-6 inline-block rounded-full bg-sand px-3.5 py-1.5 text-sm font-semibold text-brown-deep">
          A private reading journal
        </p>
        <h1
          id="hero-heading"
          className="mb-6 font-serif text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl lg:text-[64px]"
        >
          Your reading life, <span className="text-brown">kept beautifully.</span>
        </h1>
        <p className="mb-9 max-w-[520px] text-lg leading-relaxed text-muted sm:text-[19px]">
          Track what you want to read, what you are reading and what you have finished. Keep your notes, favourite
          quotes and yearly goal in one calm place.
        </p>
        <div className="mb-6 flex flex-wrap gap-3.5">
          <PillLink href="/signup">Create your free account</PillLink>
          <PillLink href="/login" variant="secondary">
            Log in
          </PillLink>
        </div>
        <p className="text-sm text-muted">Free. Private by default. Export your data any time.</p>
      </div>

      <div className="flex min-w-0 justify-center">
        <div className="w-full max-w-[500px]">
          <ShelfIllustration />
          {/* A made-up example, not the reader's data: the word "Example" stays visible. */}
          <div className="relative -mt-3.5 ml-0 w-full max-w-[300px] rounded-2xl border border-line bg-surface px-5 py-[18px] shadow-[0_12px_28px_rgb(46_42_37/0.14)] sm:ml-7">
            <div className="flex justify-between text-[13px] text-muted">
              <span className="font-semibold text-sage-deep">Currently reading</span>
              <span>Example</span>
            </div>
            <p className="mt-1.5 mb-3 font-serif text-[19px] font-semibold">A Book Title</p>
            <div className="h-2 rounded-full bg-sand">
              <div className="h-2 w-[62%] rounded-full bg-sage-deep" />
            </div>
            <p className="mt-2 text-[13px] text-muted">62% read</p>
          </div>
        </div>
      </div>
    </section>
  );
}

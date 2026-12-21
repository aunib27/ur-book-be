import { PillLink } from "./pill-link";

export function FinalCta() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="mb-14 rounded-[28px] bg-sage-deep px-6 py-14 text-center text-surface sm:px-8 sm:py-16"
    >
      <h2 id="cta-heading" className="mb-3.5 font-serif text-3xl leading-tight font-semibold sm:text-[42px]">
        Start your reading journal today
      </h2>
      <p className="mx-auto mb-8 max-w-[480px] text-lg leading-relaxed">
        Your next book deserves a proper place on the shelf.
      </p>
      <PillLink href="/signup" variant="onSage">
        Create your free account
      </PillLink>
    </section>
  );
}

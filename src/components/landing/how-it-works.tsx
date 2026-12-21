const STEPS = [
  { title: "Create a free account", text: "Sign up with your email. No credit card, nothing to install." },
  { title: "Add the books you know", text: "Search, pick your book, and put it on the right shelf." },
  { title: "Read and write it down", text: "Update your page, save a quote, finish a book, watch your year take shape." },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-heading" className="scroll-mt-4 pt-6 pb-20 sm:pb-24">
      <h2 id="how-heading" className="mb-12 text-center font-serif text-3xl leading-tight font-semibold sm:text-[44px]">
        Up and running in a minute
      </h2>
      <ol className="grid gap-10 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="min-w-0">
            {/* The list already numbers the steps for screen readers. */}
            <span aria-hidden="true" className="block font-serif text-[56px] leading-none font-semibold text-brown">
              {index + 1}
            </span>
            <h3 className="mt-2.5 mb-2 text-xl font-semibold">{step.title}</h3>
            <p className="leading-relaxed text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

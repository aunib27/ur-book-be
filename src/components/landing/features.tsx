import type { ReactNode } from "react";

// Simple line icons (24x24, stroke only). They are decorative: the heading
// next to each one says what the feature is.
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="34"
      height="34"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-sage-deep"
    >
      {children}
    </svg>
  );
}

const FEATURES: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Find any book",
    text: "Search by title or ISBN, or add a book by hand when it is not in the catalogue.",
    icon: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </>
    ),
  },
  {
    title: "Four simple shelves",
    text: "Want to Read, Currently Reading, Read and DNF. Move a book with one tap.",
    icon: <path d="M4 20V6M9 20V4M14 20V8M19 20L16 5" />,
  },
  {
    title: "Journal your progress",
    text: "Log the page you reached, add a rating and a one-line reaction, write a review.",
    icon: (
      <>
        <path d="M4 20l1-4L16 5l3 3L8 19z" />
        <path d="M14 7l3 3" />
      </>
    ),
  },
  {
    title: "Keep your quotes",
    text: "Save the lines you love with a page number and a note of your own.",
    icon: <path d="M9 7H5v6h4l-2 4M19 7h-4v6h4l-2 4" />,
  },
  {
    title: "Bookshelf and stats",
    text: "See finished books on your shelf, your monthly and yearly stats, and your reading goal.",
    icon: <path d="M4 20h16M7 20v-7M12 20V6M17 20v-10" />,
  },
  {
    title: "Your data stays yours",
    text: "Private by default. Export everything as CSV, or delete your account whenever you like.",
    icon: (
      <>
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 018 0v3" />
      </>
    ),
  },
];

export function Features() {
  return (
    <section id="features" aria-labelledby="features-heading" className="scroll-mt-4 pt-6 pb-16 sm:pb-24">
      <h2 id="features-heading" className="mb-3 text-center font-serif text-3xl leading-tight font-semibold sm:text-[44px]">
        Everything a reading journal needs
      </h2>
      <p className="mx-auto mb-12 max-w-[560px] text-center text-lg leading-relaxed text-muted">
        Simple on purpose. No feeds, no noise, just your books.
      </p>
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="min-w-0 rounded-[20px] border border-line bg-surface p-7">
            <Icon>{feature.icon}</Icon>
            <h3 className="mt-4 mb-2 font-serif text-[22px] font-semibold">{feature.title}</h3>
            <p className="leading-relaxed text-muted">{feature.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

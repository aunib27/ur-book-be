// The row of books in the hero (ported from docs/design/landing-shelf.svg).
// Purely decorative, so it is hidden from screen readers. Colours that match
// a design token use it (so the shelf follows the palette); the six extra book
// tints exist only in this drawing and are plain hex values on purpose.

type Book = { x: number; y: number; w: number; h: number; fill: string };

const SAGE_DEEP = "fill-sage-deep";
const SAGE = "fill-sage";
const SAGE_DEEPER = "fill-sage-deeper";
const BROWN = "fill-brown";

const BOOKS: Book[] = [
  { x: 16, y: 25, w: 32, h: 175, fill: SAGE_DEEP },
  { x: 52, y: 25, w: 32, h: 175, fill: BROWN },
  { x: 87, y: 25, w: 24, h: 175, fill: "#C48B5A" },
  { x: 115, y: 100, w: 24, h: 100, fill: SAGE },
  { x: 143, y: 80, w: 28, h: 120, fill: "#D9B48A" },
  { x: 174, y: 25, w: 20, h: 175, fill: SAGE_DEEPER },
  { x: 198, y: 50, w: 32, h: 150, fill: "#A47148" },
  { x: 233, y: 25, w: 20, h: 175, fill: "#E7C9A8" },
  { x: 256, y: 100, w: 20, h: 100, fill: "#6B8F73" },
  { x: 279, y: 25, w: 24, h: 175, fill: "#9C6B45" },
  { x: 306, y: 60, w: 32, h: 140, fill: SAGE_DEEP },
  { x: 342, y: 25, w: 24, h: 175, fill: BROWN },
  { x: 369, y: 40, w: 28, h: 160, fill: "#C48B5A" },
  { x: 400, y: 40, w: 20, h: 160, fill: SAGE },
  { x: 424, y: 25, w: 32, h: 175, fill: "#D9B48A" },
];

function fillProps(fill: string) {
  return fill.startsWith("fill-") ? { className: fill } : { fill };
}

function Spine({ x, y, w, h, fill, stripes = 2 }: Book & { stripes?: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={3} {...fillProps(fill)} />
      <rect x={x + 4} y={y + 12} width={w - 8} height={3} className="fill-surface" opacity={0.55} />
      {stripes > 1 && <rect x={x + 4} y={y + 19} width={w - 8} height={3} className="fill-surface" opacity={0.35} />}
    </>
  );
}

export function ShelfIllustration() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 544 232" className="block w-full">
      <g>
        {BOOKS.map((book) => (
          <Spine key={book.x} {...book} />
        ))}
        {/* The book leaning on the others */}
        <g transform="rotate(14 467 200)">
          <Spine x={467} y={46} w={30} h={154} fill={BROWN} stripes={1} />
        </g>
      </g>
      {/* The shelf board and its shadow */}
      <rect x={4} y={200} width={512} height={16} rx={5} className="fill-brown" />
      <rect x={16} y={216} width={488} height={6} rx={3} className="fill-brown-deep" opacity={0.35} />
    </svg>
  );
}

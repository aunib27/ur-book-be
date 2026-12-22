import * as assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import { readExportZip, parseExportHtml, decodeEntities } from "./export-html";
import { parseLibakData, readLibak } from "./libak";
import { linkBooks, progressPercent, suggestStatus } from "./link";
import { cleanSearchTitle, lithiumExternalId, normaliseHighlight, normaliseTitleForMatch } from "./normalise";
import { ImportError, type ExportBook, type LibakBook } from "./types";
import { listZip } from "./zip";

// ---- fixtures built in memory (no real user data) ------------------------------

function crc32(b: Uint8Array): number {
  let c = ~0;
  for (const x of b) {
    c ^= x;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function makeZip(files: { name: string; data: Uint8Array | string; store?: boolean }[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const raw = typeof f.data === "string" ? enc.encode(f.data) : f.data;
    const body = f.store ? raw : deflateRawSync(raw);
    const name = enc.encode(f.name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(f.store ? 0 : 8, 8);
    local.writeUInt32LE(crc32(raw), 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(f.store ? 0 : 8, 10);
    cen.writeUInt32LE(crc32(raw), 16); cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(raw.length, 24); cen.writeUInt16LE(name.length, 28); cen.writeUInt32LE(offset, 42);
    parts.push(local, name, body);
    central.push(cen, name);
    offset += 30 + name.length + body.length;
  }
  const cenBytes = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cenBytes.length, 12); end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, cenBytes, end]));
}

const varint = (n: number): number[] => {
  const out: number[] = [];
  let v = n;
  while (v >= 0x80) { out.push((v % 0x80) | 0x80); v = Math.floor(v / 0x80); }
  out.push(v);
  return out;
};
const lenField = (no: number, b: Uint8Array | string) => { const d = typeof b === "string" ? new TextEncoder().encode(b) : b; return [...varint(no * 8 + 2), ...varint(d.length), ...d]; };
const numField = (no: number, n: number) => [...varint(no * 8), ...varint(n)];

function libakBook(hash: string, position: number, texts: string[]): number[] {
  return [
    ...lenField(1, hash), ...lenField(2, JSON.stringify({ position, url: "x" })), ...numField(3, 0),
    ...numField(4, 1736892810135), ...numField(5, 1789325767907),
    ...texts.flatMap((t) => lenField(7, new Uint8Array([...lenField(1, "c.xhtml"), ...lenField(4, t), ...lenField(5, "Chapter 1")]))),
  ];
}
const libakData = (version: number, books: number[][]) => new Uint8Array([...numField(1, version), ...lenField(2, "0.26.0.1"), ...books.flatMap((b) => lenField(3, new Uint8Array(b)))]);

const html = (title: string, hl: [string, string][], bm: [string, string][] = []) =>
  `<html><head><style>.x{}</style></head><body><h1>${title}</h1><h2>Highlights</h1>` +
  hl.map(([s, t]) => `<div class='annotation'>\n<div class='color' style='background-color: #7cc6f7'></div>\n<div class='title'>${s}</div>\n<div class='highlight'>${t}</div>\n</div>`).join("\n") +
  `<h2>Bookmarks</h1><ul>${bm.map(([l, c]) => `<li><div class='bookmark-title'>${l}</div>\n<div class='bookmark-content'>${c}</div>\n</li>`).join("")}</ul></body></html>`;

// ---- tests --------------------------------------------------------------------

test("zip: reads deflated and stored entries, skips folders", async () => {
  const z = makeZip([{ name: "a.txt", data: "hello" }, { name: "dir/", data: "", store: true }, { name: "b.txt", data: "world", store: true }]);
  const e = listZip(z);
  assert.deepEqual(e.map((x) => x.name), ["a.txt", "b.txt"]);
  assert.equal(new TextDecoder().decode(await e[0].read()), "hello");
  assert.equal(new TextDecoder().decode(await e[1].read()), "world");
});

test("zip: garbage, tiny and truncated files give a clear error", () => {
  for (const bytes of [new Uint8Array(0), new Uint8Array(100), new TextEncoder().encode("not a zip at all, just text, long enough to pass the size check")]) {
    assert.throws(() => listZip(bytes), (e: unknown) => e instanceof ImportError && e.code === "not_a_zip");
  }
  const z = makeZip([{ name: "a.txt", data: "hello" }]);
  assert.throws(() => listZip(z.subarray(0, z.length - 10)), ImportError);
});

test("zip: size limit and encrypted entries are refused", async () => {
  assert.throws(() => listZip(new Uint8Array(100), 50), (e: unknown) => e instanceof ImportError && e.code === "zip_too_large");
  const z = makeZip([{ name: "a.txt", data: "hello" }]);
  const enc = new Uint8Array(z); // set the "encrypted" flag in the central directory
  const eocd = enc.length - 22; const cen = new DataView(enc.buffer).getUint32(eocd + 16, true);
  enc[cen + 8] |= 1;
  await assert.rejects(() => listZip(enc)[0].read(), (e: unknown) => e instanceof ImportError && e.code === "zip_unsupported");
});

test("export html: title, highlights with chapter, bookmarks, entities", () => {
  const b = parseExportHtml(html("Blood &amp; Honey", [["Chapter 1: A Field", "It&#8217;s nearly"]], [["Chapter Five", "Page 269"]]))!;
  assert.equal(b.title, "Blood & Honey");
  assert.deepEqual(b.highlights, [{ text: "It’s nearly", section: "Chapter 1: A Field", note: "" }]);
  assert.deepEqual(b.bookmarks, [{ label: "Chapter Five", location: "Page 269" }]);
  assert.equal(decodeEntities("&#x41;&lt;b&gt;&unknown;"), "A<b>&unknown;");
});

test("export html: markup in highlights stays text; empty book; file name fallback", () => {
  const b = parseExportHtml(html("T", [["C", "<script>alert(1)</script>x"]]))!;
  assert.equal(b.highlights[0].text, "alert(1)x");
  assert.deepEqual(parseExportHtml(html("Empty", []))!.highlights, []);
  assert.equal(parseExportHtml("<body>no heading</body>", "dir/My Book.html")!.title, "My Book");
  assert.equal(parseExportHtml("<body></body>"), null);
});

test("export zip: books, duplicate titles renamed, other files ignored, empty/corrupt refused", async () => {
  const z = makeZip([
    { name: "A.html", data: html("Same", [["C", "one"]]) },
    { name: "B.html", data: html("Same", []) },
    { name: "notes.txt", data: "ignore me" },
    { name: "__MACOSX/._A.html", data: "junk" },
  ]);
  const r = await readExportZip(z);
  assert.deepEqual(r.books.map((b) => b.title), ["Same", "Same #2"]);
  assert.deepEqual(r.renamed, ["Same"]);
  await assert.rejects(() => readExportZip(makeZip([{ name: "x.txt", data: "no html" }])), (e: unknown) => e instanceof ImportError && e.code === "empty_export");
  await assert.rejects(() => readExportZip(new Uint8Array(200)), (e: unknown) => e instanceof ImportError && e.code === "not_a_zip");
});

test("libak: parses books, progress, dates beyond 32 bits, highlights", () => {
  const l = parseLibakData(libakData(109, [libakBook("abc", 0.57, ["Hello", "World"]), libakBook("def", 2, [])]));
  assert.equal(l.versionCode, 109);
  assert.equal(l.books.length, 2);
  assert.deepEqual(l.books[0], { hash: "abc", progress: 0.57, addedAt: 1736892810135, lastOpenedAt: 1789325767907, highlightTexts: ["Hello", "World"] });
  assert.equal(l.books[1].progress, 1); // clamped
});

test("libak: unsupported version, not-a-backup and damaged data give clear errors", async () => {
  assert.throws(() => parseLibakData(libakData(999, [libakBook("a", 0.1, [])])), (e: unknown) => e instanceof ImportError && e.code === "libak_version");
  assert.throws(() => parseLibakData(new Uint8Array([0x0a, 0x02, 0x68, 0x69])), (e: unknown) => e instanceof ImportError && e.code === "not_a_libak");
  assert.throws(() => parseLibakData(new Uint8Array([0x1a, 0xff, 0x7f, 1])), (e: unknown) => e instanceof ImportError && e.code === "libak_corrupt");
  await assert.rejects(() => readLibak(makeZip([{ name: "other", data: "x" }])), (e: unknown) => e instanceof ImportError && e.code === "not_a_libak");
  await assert.rejects(() => readLibak(new Uint8Array(100)), (e: unknown) => e instanceof ImportError && e.code === "not_a_libak");
  const ok = await readLibak(makeZip([{ name: "data", data: libakData(109, [libakBook("a", 0.5, ["x"])]) }]));
  assert.equal(ok.books[0].progress, 0.5);
});

const eb = (title: string, texts: string[]): ExportBook => ({ title, bookmarks: [], highlights: texts.map((text) => ({ text, section: "", note: "" })) });
const lb = (hash: string, texts: string[], progress = 0.5): LibakBook => ({ hash, progress, addedAt: null, lastOpenedAt: null, highlightTexts: texts });

test("link: strong (2 shared, or 1 long), weak (1 short), none, ambiguous", () => {
  const books = [eb("A", ["First one", "Second one"]), eb("B", ["on", "A long highlight with many letters inside"]), eb("C", ["on"]), eb("D", ["zzz"])];
  const r = linkBooks(books, [lb("h1", ["first ONE!", "second one"]), lb("h2", ["A long highlight with many letters inside"]), lb("h3", ["on"]), lb("h4", ["nothing"])]);
  assert.equal(r.get(0)?.level, "strong");
  assert.equal(r.get(1)?.level, "strong");
  assert.equal(r.has(2), false, "h3 'on' matches B and C: ambiguous");
  assert.equal(r.has(3), false);
  const weak = linkBooks([eb("A", ["short"]), eb("B", ["other"])], [lb("h", ["Short"])]);
  assert.equal(weak.get(0)?.level, "weak");
});

test("link: a clear strong candidate beats stray weak ones; two backup books on one title drop both", () => {
  const r = linkBooks([eb("A", ["on", "alpha beta gamma", "delta"]), eb("B", ["on"])], [lb("h", ["on", "alpha beta gamma", "delta"])]);
  assert.equal(r.get(0)?.level, "strong");
  assert.equal(r.size, 1);
  const dup = linkBooks([eb("A", ["one", "two"])], [lb("h1", ["one", "two"]), lb("h2", ["one", "two"])]);
  assert.equal(dup.size, 0);
});

test("link: status suggestion and percent", () => {
  assert.equal(suggestStatus(1), "read");
  assert.equal(suggestStatus(0.4), "currently_reading");
  assert.equal(suggestStatus(0), "want_to_read");
  assert.equal(progressPercent(0.057), 6);
  assert.equal(progressPercent(5), 100);
});

test("normalise: highlights, titles and the external id", () => {
  assert.equal(normaliseHighlight("It’s  nearly!"), normaliseHighlight("its nearly"));
  assert.equal(cleanSearchTitle("The Fury of the Gods: Book Three of the Bloodsworn"), "The Fury of the Gods");
  assert.equal(normaliseTitleForMatch("The Café: A Tale"), "cafe");
  assert.equal(lithiumExternalId("Mistborn: The Final Empire"), "lithium:mistborn the final empire");
  assert.notEqual(lithiumExternalId("Mistborn: A"), lithiumExternalId("Mistborn: B"));
  assert.equal(lithiumExternalId("  Ünï  Code "), lithiumExternalId("uni code"));
});

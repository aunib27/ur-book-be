import { ImportError, LIMITS, type Libak, type LibakBook } from "./types";
import { listZip } from "./zip";

// Reads a Lithium .libak backup: a ZIP with one file, "data", that holds a
// protobuf message. Only the few fields v1 needs are read (the layout comes
// from a real backup of app 0.26.0.1). Unknown fields are skipped, so small
// format additions don't break it; an unknown versionCode is refused.

/** Backup versionCodes this parser was checked against. */
export const SUPPORTED_VERSION_CODES = [109];

type Field = { no: number; wire: number; num: number; bytes: Uint8Array | null };

function* fields(buf: Uint8Array): Generator<Field> {
  let i = 0;
  const varint = (): number => {
    let result = 0;
    for (let shift = 0, n = 0; n < 10; n++, shift += 7) {
      if (i >= buf.length) throw new ImportError("libak_corrupt", "This backup file looks damaged.");
      const b = buf[i++];
      result += (b & 0x7f) * 2 ** shift; // multiplication: millisecond dates exceed 32 bits
      if (b < 0x80) return result;
    }
    throw new ImportError("libak_corrupt", "This backup file looks damaged.");
  };
  while (i < buf.length) {
    const key = varint();
    const no = Math.floor(key / 8);
    const wire = key % 8;
    if (wire === 0) yield { no, wire, num: varint(), bytes: null };
    else if (wire === 2) {
      const len = varint();
      if (i + len > buf.length) throw new ImportError("libak_corrupt", "This backup file looks damaged.");
      yield { no, wire, num: 0, bytes: buf.subarray(i, i + len) };
      i += len;
    } else if (wire === 1 || wire === 5) {
      const len = wire === 1 ? 8 : 4;
      if (i + len > buf.length) throw new ImportError("libak_corrupt", "This backup file looks damaged.");
      i += len;
      yield { no, wire, num: 0, bytes: null };
    } else throw new ImportError("libak_corrupt", "This backup file looks damaged.");
  }
}

const utf8 = new TextDecoder("utf-8");
const ms = (n: number) => (Number.isFinite(n) && n > 0 ? n : null);

function parseBook(buf: Uint8Array): LibakBook | null {
  let hash = "";
  let progress: number | null = null;
  let addedAt: number | null = null;
  let lastOpenedAt: number | null = null;
  const highlightTexts: string[] = [];
  for (const f of fields(buf)) {
    if (f.no === 1 && f.bytes) hash = utf8.decode(f.bytes);
    else if (f.no === 2 && f.bytes) {
      try {
        const p = (JSON.parse(utf8.decode(f.bytes)) as { position?: unknown }).position;
        if (typeof p === "number" && Number.isFinite(p)) progress = Math.min(1, Math.max(0, p));
      } catch {
        /* no usable position */
      }
    } else if (f.no === 4 && f.wire === 0) addedAt = ms(f.num);
    else if (f.no === 5 && f.wire === 0) lastOpenedAt = ms(f.num);
    else if (f.no === 7 && f.bytes) {
      for (const a of fields(f.bytes)) if (a.no === 4 && a.bytes) {
        const text = utf8.decode(a.bytes).trim();
        if (text) highlightTexts.push(text);
      }
    }
  }
  return hash ? { hash, progress, addedAt, lastOpenedAt, highlightTexts } : null;
}

export function parseLibakData(data: Uint8Array): Libak {
  let versionCode = -1;
  let appVersion: string | null = null;
  const books: LibakBook[] = [];
  let highlightTotal = 0;
  for (const f of fields(data)) {
    if (f.no === 1 && f.wire === 0) versionCode = f.num;
    else if (f.no === 2 && f.bytes) appVersion = utf8.decode(f.bytes).slice(0, 40);
    else if (f.no === 3 && f.bytes) {
      if (versionCode >= 0 && !SUPPORTED_VERSION_CODES.includes(versionCode)) break;
      const book = parseBook(f.bytes);
      if (book) {
        highlightTotal += book.highlightTexts.length;
        if (books.length >= LIMITS.books || highlightTotal > LIMITS.highlights) throw new ImportError("too_many", "This backup holds more books or highlights than the importer accepts.");
        books.push(book);
      }
    }
  }
  if (versionCode < 0) throw new ImportError("not_a_libak", "This doesn't look like a Lithium backup. Use Lithium: Settings, Backups, Create new backup.");
  if (!SUPPORTED_VERSION_CODES.includes(versionCode)) {
    throw new ImportError("libak_version", "This backup version isn't supported yet. You can still import the export ZIP; reading progress will be left out.");
  }
  return { versionCode, appVersion, books };
}

export async function readLibak(bytes: Uint8Array): Promise<Libak> {
  if (bytes.length > LIMITS.libakBytes) throw new ImportError("zip_too_large", "This backup is larger than expected, so it was not opened.");
  let entries;
  try {
    entries = listZip(bytes, LIMITS.libakBytes);
  } catch (e) {
    if (e instanceof ImportError && e.code === "not_a_zip") {
      throw new ImportError("not_a_libak", "This doesn't look like a Lithium backup. Use Lithium: Settings, Backups, Create new backup.");
    }
    throw e;
  }
  const entry = entries.find((e) => e.name === "data");
  if (!entry) throw new ImportError("not_a_libak", "This doesn't look like a Lithium backup. Use Lithium: Settings, Backups, Create new backup.");
  return parseLibakData(await entry.read());
}

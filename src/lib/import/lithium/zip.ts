import { ImportError, LIMITS } from "./types";

// A small ZIP reader. It uses the browser's built-in DecompressionStream, so
// no library is needed. It reads the central directory (the reliable index at
// the end of the file), supports "stored" and "deflate" entries only, and
// refuses encrypted, ZIP64 and oversized files with a plain message.

export type ZipEntry = { name: string; size: number; read: () => Promise<Uint8Array> };

const EOCD_SIG = 0x06054b50;
const CEN_SIG = 0x02014b50;
const LOC_SIG = 0x04034b50;

const bad = () => new ImportError("not_a_zip", "This file isn't a valid ZIP file. Pick the file Lithium exported, without renaming or unpacking it.");

async function inflateRaw(data: Uint8Array, maxBytes: number): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new ImportError("browser_unsupported", "This browser can't unpack ZIP files. Update your browser (Chrome, Edge, Firefox or Safari 16.4 or newer) and try again.");
  }
  let stream: ReadableStream<Uint8Array>;
  try {
    // Copy into a fresh ArrayBuffer-backed array so the stream accepts it.
    const input = new Uint8Array(data);
    stream = new Blob([input]).stream().pipeThrough(new DecompressionStream("deflate-raw")) as ReadableStream<Uint8Array>;
  } catch {
    throw new ImportError("browser_unsupported", "This browser can't unpack ZIP files. Update your browser and try again.");
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    const reader = stream.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) {
        await reader.cancel();
        throw new ImportError("zip_too_large", "A file inside the ZIP is much larger than expected, so it was not opened.");
      }
      chunks.push(value);
    }
  } catch (e) {
    if (e instanceof ImportError) throw e;
    throw bad();
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

export function listZip(bytes: Uint8Array, maxTotal: number = LIMITS.zipBytes): ZipEntry[] {
  if (bytes.length > maxTotal) {
    throw new ImportError("zip_too_large", `This file is larger than ${Math.round(maxTotal / 1024 / 1024)} MB, which is more than a Lithium export should be.`);
  }
  if (bytes.length < 22) throw bad();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // End-of-central-directory record: search backwards (a comment may follow it).
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === EOCD_SIG) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw bad();
  const count = view.getUint16(eocd + 10, true);
  const cenSize = view.getUint32(eocd + 12, true);
  const cenOffset = view.getUint32(eocd + 16, true);
  if (count === 0xffff || cenSize === 0xffffffff || cenOffset === 0xffffffff) {
    throw new ImportError("zip_unsupported", "This ZIP uses a format that isn't supported (ZIP64).");
  }
  if (count > LIMITS.entries) throw new ImportError("too_many", "This ZIP contains too many files to be a Lithium export.");
  if (cenOffset + cenSize > bytes.length) throw bad();

  const decoder = new TextDecoder("utf-8");
  const entries: ZipEntry[] = [];
  let p = cenOffset;
  for (let n = 0; n < count; n++) {
    if (p + 46 > bytes.length || view.getUint32(p, true) !== CEN_SIG) throw bad();
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const size = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    if (p + 46 + nameLen > bytes.length) throw bad();
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith("/")) continue; // folder
    entries.push({
      name,
      size,
      read: async () => {
        if (flags & 1) throw new ImportError("zip_unsupported", "This ZIP is password protected, which isn't supported.");
        if (size > LIMITS.entryBytes) throw new ImportError("zip_too_large", "A file inside the ZIP is much larger than expected, so it was not opened.");
        if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== LOC_SIG) throw bad();
        const start = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
        if (start + compSize > bytes.length) throw bad();
        const raw = bytes.subarray(start, start + compSize);
        if (method === 0) return raw.slice();
        if (method === 8) {
          const out = await inflateRaw(raw, Math.min(LIMITS.entryBytes, Math.max(size, 1) + 1024));
          return out;
        }
        throw new ImportError("zip_unsupported", "This ZIP uses a compression method that isn't supported.");
      },
    });
  }
  return entries;
}

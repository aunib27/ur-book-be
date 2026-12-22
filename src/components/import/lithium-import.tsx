"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { importLithiumChunk, matchLithiumTitles } from "@/app/(app)/import/actions";
import { BookCover } from "@/components/books/book-cover";
import { Alert } from "@/components/ui/alert";
import { readExportZip } from "@/lib/import/lithium/export-html";
import { readLibak } from "@/lib/import/lithium/libak";
import { linkBooks, progressPercent, suggestStatus } from "@/lib/import/lithium/link";
import { ImportError, type BookLink, type ExportBook } from "@/lib/import/lithium/types";
import { READING_STATUSES, STATUS_LABELS, type ReadingStatus } from "@/lib/books/status";
import {
  IMPORT_CHUNK_MAX_BYTES,
  MATCH_MAX_TITLES,
  type ImportBookInput,
  type ImportBookResult,
  type TitleMatch,
} from "@/lib/validation/import";

// Lithium import (M14). The files are read and parsed in this browser; only the
// books the reader chooses are sent, in small batches (at most 5 books and
// 700 KB each), so a lost connection never loses what was already saved.

const CHUNK_BOOKS = 5;
const field =
  "mt-1 block min-h-11 w-full rounded-input border border-line bg-surface px-3 py-2 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown";
const button =
  "inline-flex min-h-11 items-center justify-center rounded-input px-5 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-60";
const primary = `${button} bg-sage-deep text-white hover:bg-sage-deeper`;
const secondary = `${button} border border-line bg-surface text-ink hover:border-sage`;

type Row = {
  id: number;
  book: ExportBook;
  link: BookLink | null;
  match: TitleMatch | null; // null while matching
  choice: string; // "" = not chosen yet, "own" = private book, otherwise an Open Library key
  include: boolean;
  status: ReadingStatus;
  useProgress: boolean;
  duplicate: "merge" | "skip";
  result: ImportBookResult | null;
};

type Phase = "pick" | "reading" | "review" | "importing" | "done";

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

function applyMatch(row: Row, match: TitleMatch): Row {
  const choice = match.confident !== null ? match.candidates[match.confident].key : match.candidates.length === 0 && !match.failed ? "own" : "";
  return { ...row, match, choice, include: choice !== "" };
}

function existingOf(row: Row): boolean {
  if (!row.match) return false;
  const picked = row.match.candidates.find((c) => c.key === row.choice);
  return row.match.alreadyImported || (picked?.inLibrary ?? false);
}

function toWillImport(r: Row): boolean {
  return r.include && r.choice !== "" && !(existingOf(r) && r.duplicate === "skip");
}

function toPayload(r: Row): ImportBookInput {
  const progress = r.link && r.useProgress && r.link.libak.progress !== null ? progressPercent(r.link.libak.progress) : null;
  return {
    title: r.book.title,
    olKey: r.choice === "own" ? null : r.choice,
    status: r.status,
    progressPercent: progress,
    highlights: r.book.highlights,
    bookmarks: r.book.bookmarks.map((b) => ({ label: b.label, location: b.location })),
  };
}

const sizeOf = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;

export function LithiumImport() {
  const [phase, setPhase] = useState<Phase>("pick");
  const [rows, setRows] = useState<Row[]>([]);
  const [zip, setZip] = useState<File | null>(null);
  const [backup, setBackup] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState({ label: "", done: 0, total: 0 });
  const stop = useRef(false);

  const patch = (id: number, change: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...change } : r)));

  async function matchRows(list: Row[]) {
    stop.current = false;
    const pending = list.filter((r) => !r.match || r.match.failed);
    setProgress({ label: "Matching books with Open Library", done: 0, total: pending.length });
    for (let i = 0; i < pending.length && !stop.current; i += MATCH_MAX_TITLES) {
      const batch = pending.slice(i, i + MATCH_MAX_TITLES);
      const res = await matchLithiumTitles({ titles: batch.map((r) => r.book.title) });
      setRows((all) =>
        all.map((r) => {
          const at = batch.findIndex((b) => b.id === r.id);
          if (at < 0) return r;
          const m: TitleMatch = res.ok ? res.matches[at] : { title: r.book.title, candidates: [], confident: null, alreadyImported: false, failed: true };
          return applyMatch(r, m);
        }),
      );
      if (!res.ok) setError(res.message);
      setProgress((p) => ({ ...p, done: Math.min(pending.length, i + batch.length) }));
    }
  }

  async function readFiles() {
    if (!zip) return;
    setError(null);
    setNotice(null);
    setPhase("reading");
    setProgress({ label: "Reading your files", done: 0, total: 1 });
    try {
      const { books, renamed } = await readExportZip(new Uint8Array(await zip.arrayBuffer()));
      let links = new Map<number, BookLink>();
      const notes: string[] = [];
      if (renamed.length) notes.push(`${plural(renamed.length, "title")} appeared more than once and the later copies were numbered (#2).`);
      if (backup) {
        try {
          links = linkBooks(books, (await readLibak(new Uint8Array(await backup.arrayBuffer()))).books);
        } catch (e) {
          notes.push(`The backup was skipped: ${e instanceof ImportError ? e.message : "it could not be read."} The export ZIP is still imported.`);
        }
      }
      const initial: Row[] = books.map((book, id) => {
        const link = links.get(id) ?? null;
        const strong = link?.level === "strong";
        return {
          id,
          book,
          link,
          match: null,
          choice: "",
          include: false,
          status: strong && link?.libak.progress != null ? suggestStatus(link.libak.progress) : "want_to_read",
          useProgress: strong,
          duplicate: "merge",
          result: null,
        };
      });
      setRows(initial);
      setNotice(notes.join(" ") || null);
      await matchRows(initial);
      setPhase("review");
    } catch (e) {
      setError(e instanceof ImportError ? e.message : "We couldn't read these files. Check that you picked the Lithium export ZIP.");
      setPhase("pick");
    }
  }

  async function runImport(only?: "failed") {
    stop.current = false;
    const queue = rows.filter((r) => toWillImport(r) && (only ? r.result?.ok === false : !r.result?.ok));
    setPhase("importing");
    setProgress({ label: "Importing", done: 0, total: queue.length });
    let at = 0;
    while (at < queue.length && !stop.current) {
      const chunk: Row[] = [];
      let bytes = 0;
      while (at < queue.length && chunk.length < CHUNK_BOOKS) {
        const size = sizeOf(toPayload(queue[at]));
        if (size > IMPORT_CHUNK_MAX_BYTES) {
          patch(queue[at].id, { result: { ok: false, message: "This book has too much text to import in one go.", retryable: false } });
          at++;
          continue;
        }
        if (chunk.length > 0 && bytes + size > IMPORT_CHUNK_MAX_BYTES) break;
        chunk.push(queue[at++]);
        bytes += size;
      }
      if (chunk.length === 0) continue;
      let results: ImportBookResult[];
      try {
        const res = await importLithiumChunk({ books: chunk.map(toPayload) });
        results = res.ok ? res.results : chunk.map(() => ({ ok: false as const, message: res.message, retryable: true }));
      } catch {
        results = chunk.map(() => ({ ok: false as const, message: "The connection was lost. Try again.", retryable: true }));
      }
      setRows((all) => all.map((r) => {
        const i = chunk.findIndex((c) => c.id === r.id);
        return i < 0 ? r : { ...r, result: results[i] ?? null };
      }));
      setProgress((p) => ({ ...p, done: Math.min(queue.length, at) }));
    }
    setPhase("done");
  }

  const selected = rows.filter(toWillImport);

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}
      {notice && <Alert variant="info">{notice}</Alert>}

      {phase === "pick" && (
        <section aria-labelledby="files-heading" className="space-y-5 rounded-card border border-line bg-surface p-5 shadow-soft md:p-6">
          <h2 id="files-heading" className="font-serif text-xl font-semibold">
            Choose your files
          </h2>
          <details className="rounded-input border border-line bg-cream px-4 py-1">
            <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold">How do I get these files?</summary>
            <ol className="list-decimal space-y-2 pb-3 pl-5 text-sm text-muted">
              <li>Export ZIP: in Lithium open Library, select all, then Export data.</li>
              <li>Backup (optional): in Lithium open Settings, Backups, Create new backup. It adds reading progress for books that have highlights.</li>
            </ol>
          </details>
          <div>
            <label htmlFor="zip-file" className="block text-sm font-medium text-ink">
              Export ZIP (required)
            </label>
            <input id="zip-file" type="file" onChange={(e) => setZip(e.target.files?.[0] ?? null)} className={`${field} file:mr-3 file:rounded-input file:border-0 file:bg-sage file:px-3 file:py-1.5 file:font-semibold file:text-ink`} />
          </div>
          <div>
            <label htmlFor="libak-file" className="block text-sm font-medium text-ink">
              Backup (.libak, optional)
            </label>
            <input id="libak-file" type="file" onChange={(e) => setBackup(e.target.files?.[0] ?? null)} className={`${field} file:mr-3 file:rounded-input file:border-0 file:bg-sage file:px-3 file:py-1.5 file:font-semibold file:text-ink`} />
            <p className="mt-1 text-sm text-muted">Adds reading progress for books with highlights.</p>
          </div>
          <p className="text-sm text-muted">Your files never leave this device. Only the books you choose to import are sent, after you review them.</p>
          <button type="button" disabled={!zip} onClick={readFiles} className={primary}>
            Read files
          </button>
        </section>
      )}

      {(phase === "reading" || phase === "importing") && (
        <section aria-label="Progress" className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-soft md:p-6">
          <p role="status" className="font-medium">
            {progress.label}: {progress.done} of {progress.total}
          </p>
          <div role="progressbar" aria-label={progress.label} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done} className="h-2.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-sage" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
          </div>
          <button type="button" onClick={() => (stop.current = true)} className={secondary}>
            Stop
          </button>
        </section>
      )}

      {phase === "review" && (
        <section aria-labelledby="review-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="review-heading" className="font-serif text-xl font-semibold">
              Review {plural(rows.length, "book")}
            </h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondary} onClick={() => setRows((all) => all.map((r) => ({ ...r, include: r.choice !== "" })))}>
                Select all
              </button>
              <button type="button" className={secondary} onClick={() => setRows((all) => all.map((r) => ({ ...r, include: false })))}>
                Select none
              </button>
            </div>
          </div>
          {rows.some((r) => r.match?.failed) && (
            <Alert variant="info">
              Open Library couldn&apos;t be reached for some books.{" "}
              <button type="button" onClick={async () => { setError(null); setPhase("reading"); await matchRows(rows); setPhase("review"); }} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                Try matching again
              </button>
            </Alert>
          )}
          <ul className="space-y-3">
            {rows.map((r) => (
              <ReviewRow key={r.id} row={r} onChange={(c) => patch(r.id, c)} />
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={selected.length === 0} onClick={() => runImport()} className={primary}>
              Import {plural(selected.length, "book")}
            </button>
            <p role="status" className="text-sm text-muted">
              {selected.length} of {rows.length} selected
            </p>
          </div>
        </section>
      )}

      {phase === "done" && <Summary rows={rows} onRetry={() => runImport("failed")} onBack={() => setPhase("review")} />}
    </div>
  );
}

function ReviewRow({ row, onChange }: { row: Row; onChange: (c: Partial<Row>) => void }) {
  const { book, link, match } = row;
  const picked = match?.candidates.find((c) => c.key === row.choice) ?? null;
  const existing = existingOf(row);
  const state = !match ? "Matching…" : row.choice === "own" ? "Not found: added as your own book" : picked ? "Matched" : match.failed ? "Couldn't check Open Library" : "Pick one";
  const id = `row-${row.id}`;
  return (
    <li className="rounded-card border border-line bg-surface p-4 shadow-soft">
      <div className="flex gap-3">
        <BookCover title={picked?.title ?? book.title} author={picked?.authors.join(", ")} coverUrl={picked?.coverUrl ?? null} className="w-14 shrink-0 self-start" />
        <div className="min-w-0 flex-1 space-y-3">
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" checked={row.include} disabled={row.choice === ""} onChange={(e) => onChange({ include: e.target.checked })} className="mt-1 h-5 w-5 shrink-0 accent-sage-deep" />
            <span className="min-w-0">
              <span className="block font-serif text-lg font-semibold leading-snug wrap-anywhere">{book.title}</span>
              <span className="block text-sm text-muted">{state}</span>
            </span>
          </label>

          {match && match.candidates.length > 0 && (
            <div>
              <label htmlFor={`${id}-match`} className="block text-sm font-medium">Open Library match</label>
              <select
                id={`${id}-match`}
                value={row.choice}
                onChange={(e) => onChange({ choice: e.target.value, include: e.target.value !== "" })}
                className={field}
              >
                {row.choice === "" && <option value="">Choose a match…</option>}
                {match.candidates.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.title}
                    {c.authors.length ? ` · ${c.authors.join(", ")}` : ""}
                    {c.year ? ` · ${c.year}` : ""}
                    {c.inLibrary ? " (in your library)" : ""}
                  </option>
                ))}
                <option value="own">None of these: add as my own book</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor={`${id}-status`} className="block text-sm font-medium">Status</label>
            <select id={`${id}-status`} value={row.status} onChange={(e) => onChange({ status: e.target.value as ReadingStatus })} className={field}>
              {READING_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
          </div>

          {existing && (
            <div>
              <label htmlFor={`${id}-dup`} className="block text-sm font-medium">Already in your library</label>
              <select id={`${id}-dup`} value={row.duplicate} onChange={(e) => onChange({ duplicate: e.target.value as "merge" | "skip" })} className={field}>
                <option value="merge">Merge: add only what is new, keep my status, rating and dates</option>
                <option value="skip">Skip this book</option>
              </select>
            </div>
          )}

          {link && link.libak.progress !== null && (
            link.level === "strong" ? (
              <p className="text-sm text-muted">Reading progress from your backup: {progressPercent(link.libak.progress)}%.</p>
            ) : (
              <label className="flex min-h-11 items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={row.useProgress}
                  onChange={(e) => onChange({ useProgress: e.target.checked, ...(e.target.checked && row.status === "want_to_read" ? { status: suggestStatus(link.libak.progress ?? 0) } : {}) })}
                  className="mt-1 h-5 w-5 shrink-0 accent-sage-deep"
                />
                <span>Use {progressPercent(link.libak.progress)}% progress from the backup (a suggested match: please confirm it is this book)</span>
              </label>
            )
          )}
          {link?.libak.lastOpenedAt && <p className="text-sm text-muted">Last opened in Lithium: {new Date(link.libak.lastOpenedAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</p>}
          <p className="text-sm text-muted">
            {plural(book.highlights.length, "highlight")} · {plural(book.bookmarks.length, "bookmark")}
          </p>
        </div>
      </div>
    </li>
  );
}

function Summary({ rows, onRetry, onBack }: { rows: Row[]; onRetry: () => void; onBack: () => void }) {
  const done = rows.flatMap((r) => (r.result?.ok ? [r.result] : []));
  const failed = rows.filter((r) => r.result && !r.result.ok);
  const added = done.filter((r) => r.result === "created").length;
  const merged = done.filter((r) => r.result === "merged").length;
  const quotes = done.reduce((n, r) => n + r.quotesAdded, 0);
  const marks = done.reduce((n, r) => n + r.bookmarksAdded, 0);
  const skipped = done.reduce((n, r) => n + r.quotesInvalid + r.bookmarksInvalid, 0);
  const left = rows.filter((r) => !r.result).length;
  return (
    <section aria-labelledby="done-heading" className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft md:p-6">
      <h2 id="done-heading" className="font-serif text-xl font-semibold">Import finished</h2>
      <ul role="status" className="space-y-1 text-base">
        <li>{plural(added, "book")} added</li>
        <li>{plural(merged, "book")} merged into your library</li>
        <li>{plural(quotes, "highlight")} saved as quotes, {plural(marks, "bookmark")} saved</li>
        {skipped > 0 && <li>{plural(skipped, "highlight or bookmark")} skipped (too long)</li>}
        <li>{plural(left, "book")} left out</li>
        {failed.length > 0 && <li>{plural(failed.length, "book")} need attention</li>}
      </ul>
      {failed.length > 0 && (
        <div className="space-y-2">
          <ul className="space-y-1 text-sm text-danger">
            {failed.map((r) => (
              <li key={r.id}>{r.book.title}: {r.result && !r.result.ok ? r.result.message : ""}</li>
            ))}
          </ul>
          <button type="button" onClick={onRetry} className={primary}>Retry failed books</button>
        </div>
      )}
      <p className="text-sm text-muted">Books you finished have no finish date yet. Open a book and add one so it counts in your yearly statistics.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/library" className={primary}>Go to your library</Link>
        <button type="button" onClick={onBack} className={secondary}>Back to the list</button>
      </div>
    </section>
  );
}

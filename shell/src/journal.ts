/**
 * @file carlOS's persistent journal: every `carlos-shell:` line the backend writes to stderr and
 * every line the page sends through `backend().log` is also appended to
 * `$XDG_STATE_HOME/carlos/journal.log` (default `~/.local/state/carlos/`), one ISO time, level and
 * text each. The file is capped at 2 MB: when a line would pass it, the file becomes
 * `journal.1.log` (replacing the older one) and a new one starts, so the two hold about 4 MB. The
 * fd is held open and writes are synchronous; a failed write is reported once on stderr and never
 * throws. Installed by wrapping `process.stderr.write` once, which is the least invasive way to
 * catch the backend's existing lines and the page's `$log` fallback (`[page level] text`).
 */
import { closeSync, mkdirSync, openSync, renameSync, statSync, writeSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** The cap of one journal file, in bytes. */
export const JOURNAL_MAX_BYTES = 2 * 1024 * 1024;

export interface JournalOptions {
  /** The folder holding `journal.log`; defaults to `$XDG_STATE_HOME/carlos`. */
  dir?: string;
  /** The cap of one file, in bytes. */
  maxBytes?: number;
  /** The clock, for tests. */
  now?: () => Date;
  /** Where an append goes, for tests (the default is `fs.writeSync`). */
  write?: (fd: number, text: string) => void;
  /** Where a write failure is reported once on stderr, for tests. */
  stderr?: (text: string) => void;
}

export const journalDir = (): string => {
  const base = process.env["XDG_STATE_HOME"] ?? "";
  return base.length > 0 ? join(base, "carlos") : join(homedir(), ".local", "state", "carlos");
};

const sizeOf = (file: string): number => {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
};

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The level of a `carlos-shell:` line: a failure is a warning, anything else information. */
export const levelOf = (text: string): string => (/could not|failed|refused|unknown|error|cannot/i.test(text) ? "warn" : "info");

/** One journal line: ISO time, level and text, with any newline flattened so it stays one line. */
export const journalLine = (at: Date, level: string, text: string): string =>
  at.toISOString() + " " + level + " " + text.replace(/\s*\r?\n\s*/g, " ").trim() + "\n";

export class Journal {
  dir: string;
  file: string;
  rotated: string;
  maxBytes: number;
  stderr: (text: string) => void;
  private now: () => Date;
  private write: (fd: number, text: string) => void;
  private fd: number | null = null;
  private bytes = 0;
  private reported = false;
  private partial = "";

  constructor(options: JournalOptions = {}) {
    this.dir = options.dir ?? journalDir();
    this.file = join(this.dir, "journal.log");
    this.rotated = join(this.dir, "journal.1.log");
    this.maxBytes = options.maxBytes ?? JOURNAL_MAX_BYTES;
    this.now = options.now ?? (() => new Date());
    this.write = options.write ?? ((fd, text) => writeSync(fd, text));
    this.stderr = options.stderr ?? (() => undefined);
  }

  private open(): void {
    if (this.fd !== null) return;
    try {
      mkdirSync(this.dir, { recursive: true });
      this.bytes = sizeOf(this.file);
      this.fd = openSync(this.file, "a");
    } catch (error) {
      this.fail(error);
    }
  }

  private fail(error: unknown): void {
    if (this.reported) return;
    this.reported = true;
    try {
      this.stderr("carlos journal: could not write the journal: " + messageOf(error) + "\n");
    } catch {
      // Reporting must never throw either.
    }
  }

  private rotate(): void {
    if (this.fd !== null) {
      try {
        closeSync(this.fd);
      } catch {
        // The fd may already be gone; the rename below decides.
      }
      this.fd = null;
    }
    try {
      renameSync(this.file, this.rotated);
    } catch (error) {
      this.fail(error);
    }
    try {
      this.fd = openSync(this.file, "a");
      this.bytes = sizeOf(this.file);
    } catch (error) {
      this.fd = null;
      this.fail(error);
    }
  }

  /** Append one line (its newline is added). A failure is reported once and swallowed. */
  writeLine(level: string, text: string): void {
    try {
      if (this.fd === null) this.open();
      if (this.fd === null) return;
      const line = journalLine(this.now(), level, text);
      const size = this.bytes + Buffer.byteLength(line);
      if (this.bytes > 0 && size > this.maxBytes) this.rotate();
      if (this.fd === null) return;
      this.write(this.fd, line);
      this.bytes += Buffer.byteLength(line);
    } catch (error) {
      this.fail(error);
    }
  }

  /** Tee a chunk written to stderr, keeping partial lines until their newline arrives. */
  writeStderr(chunk: string): void {
    this.partial += chunk;
    let end = this.partial.indexOf("\n");
    while (end >= 0) {
      const line = this.partial.slice(0, end).replace(/\r$/, "");
      this.partial = this.partial.slice(end + 1);
      this.consider(line);
      end = this.partial.indexOf("\n");
    }
  }

  private consider(line: string): void {
    const shell = /^carlos-shell: ?(.*)$/.exec(line);
    if (shell !== null) {
      const text = shell[1] ?? "";
      this.writeLine(levelOf(text), text);
      return;
    }
    const page = /^\[page (info|warn|error)\] ?(.*)$/.exec(line);
    if (page !== null) this.writeLine(page[1] ?? "info", page[2] ?? "");
  }
}

const INSTALLED = Symbol.for("carlos.journal.installed");

/**
 * Install the journal over `process.stderr.write` once. The original write still runs, so the
 * session's own logging is unchanged; only lines with carlOS's prefixes are also filed.
 */
export const installJournal = (options: JournalOptions = {}): Journal => {
  const journal = new Journal(options);
  const stderr = process.stderr as unknown as Record<symbol, unknown>;
  if (stderr[INSTALLED] === true) return journal;
  stderr[INSTALLED] = true;
  const original = process.stderr.write.bind(process.stderr);
  journal.stderr = options.stderr ?? ((text: string) => original(text));
  const wrapped = (chunk: unknown, encoding?: unknown, callback?: unknown): boolean => {
    try {
      journal.writeStderr(String(chunk));
    } catch {
      // A journal never takes the shell down.
    }
    return (original as (...args: unknown[]) => boolean)(chunk, encoding, callback);
  };
  process.stderr.write = wrapped as unknown as typeof process.stderr.write;
  return journal;
};

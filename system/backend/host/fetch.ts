/**
 * @file The backend's fetch. scriptc's `fetch` and `https` look a name up with the C library on the
 * main thread, so while no name server answers (a phone that just woke, mobile data coming up) the
 * whole backend stands still for five seconds a try: no call answered, no frame prepared, no lock
 * drawn. The resolver of `node:dns` waits on the event loop, so a name is asked of it first, and the
 * request is made only once a name server has answered.
 */
import { Resolver } from "node:dns/promises";

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Ask a name server for a name; it rejects with the server's or the wait's error. */
export type AskName = (name: string) => Promise<unknown>;

/** How long one name server may take, and all of them. */
const SERVER_TIMEOUT_MS = 1500;
export const NAME_TIMEOUT_MS = 4000;

const askNameServer: AskName = (name) => new Resolver({ timeout: SERVER_TIMEOUT_MS, tries: 1 }).resolve4(name);

/** The name a URL needs looked up, "" for an address, `localhost` or what is not a URL. */
export const nameOf = (url: string): string => {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return "";
  }
  if (host === "localhost" || host.startsWith("[") || /^[\d.]+$/.test(host)) return "";
  return host;
};

/**
 * Whether a failed question was still answered: the name does not exist, or has no IPv4 address.
 * The C library then answers at once too, and may know the name from /etc/hosts or over IPv6.
 */
const wasAnswered = (error: unknown): boolean => /ENOTFOUND|ENODATA/.test(error instanceof Error ? error.message : String(error));

/** Resolves once a name server answers for the URL's name; rejects, never blocking, when none does. */
export const nameAnswers = async (url: string, ask: AskName = askNameServer, timeoutMs = NAME_TIMEOUT_MS): Promise<void> => {
  const name = nameOf(url);
  if (name.length === 0) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  const asked = ask(name).then(
    () => true,
    (error: unknown) => wasAnswered(error),
  );
  const answered = await Promise.race([asked, late]);
  clearTimeout(timer);
  if (!answered) throw new Error("ENOTFOUND: no name server answered for " + name);
};

/** `fetch`, without the backend standing still while a name cannot be looked up. */
export const fetchNamed: Fetch = async (url, init) => {
  await nameAnswers(url);
  return fetch(url, init);
};

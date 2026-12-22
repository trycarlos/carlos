/**
 * @file The per-computer route chooser: home (the LAN address) when its last success is recent
 * or a one-second connect probe answers, else the internet address the pairing learned. A request
 * moves to the other route only when it failed to connect, never after bytes may have reached the
 * host (a Noise counter would replay and the op could run twice). Network changes and app returns
 * ask for a fresh home probe. The learned internet origins are registered with the backend's AI
 * relay. Pure selection helpers and the singleton state live here, tested under node.
 */

/** How long a home success makes home the choice without probing. */
export const HOME_RECENT_MS = 5 * 60 * 1000;
/** How long the home connect probe waits. */
export const PROBE_TIMEOUT_MS = 1000;
/** How long a failed probe keeps home out of the way. */
export const PROBE_RETRY_MS = 60 * 1000;
/** How often a successful home request asks the host for its endpoints. */
export const ENDPOINTS_REFRESH_MS = 60 * 60 * 1000;

/** @import { PairingRecord, PairingEndpoints } from "./carlos-keys.js" */
/** @import { KeyPair } from "@carlos/pair" */

/** @param {unknown} value @returns {Record<string, unknown>} */
const recordOf = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : {};

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/** @param {string} url @returns {string} */
export const originOf = (url) => {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    if (parsed.username.length > 0 || parsed.password.length > 0) return "";
    return parsed.origin;
  } catch {
    return "";
  }
};

/** @param {PairingRecord | { url?: string, endpoints?: Partial<PairingEndpoints> }} pairing @returns {PairingEndpoints} */
export const endpointsOf = (pairing) => {
  const value = recordOf(pairing.endpoints);
  const number = (/** @type {unknown} */ entry) =>
    typeof entry === "number" && Number.isFinite(entry) && entry >= 0 ? entry : 0;
  const url = typeof pairing.url === "string" ? pairing.url : "";
  return {
    home: typeof value["home"] === "string" && value["home"].length > 0 ? value["home"] : url,
    internet: typeof value["internet"] === "string" ? value["internet"] : "",
    lastHomeMs: number(value["lastHomeMs"]),
    lastInternetMs: number(value["lastInternetMs"]),
  };
};

/**
 * A route as the settings sheet shows it: both addresses and which answered last.
 * @param {{ url?: string, endpoints?: Partial<PairingEndpoints> }} pairing
 */
export const publicRoutes = (pairing) => {
  const endpoints = endpointsOf(pairing);
  const last =
    endpoints.lastHomeMs === 0 && endpoints.lastInternetMs === 0
      ? ""
      : endpoints.lastInternetMs > endpoints.lastHomeMs
        ? "internet"
        : "home";
  return {
    home: endpoints.home,
    internet: endpoints.internet,
    last,
    lastMs: last === "internet" ? endpoints.lastInternetMs : last === "home" ? endpoints.lastHomeMs : 0,
  };
};

/**
 * The origins to register with the backend from a list of pairings (internet addresses only).
 * @param {Array<{ url?: string, endpoints?: Partial<PairingEndpoints> }>} pairings
 * @returns {string[]}
 */
export const internetOrigins = (pairings) => {
  /** @type {Set<string>} */
  const origins = new Set();
  for (const pairing of pairings) {
    const origin = originOf(endpointsOf(pairing).internet);
    if (origin.length > 0) origins.add(origin);
  }
  return [...origins];
};

/**
 * Whether an error is a failure to connect, never a failure after bytes may have reached the host.
 * @param {unknown} error
 * @returns {boolean}
 */
export const isConnectFailure = (error) => {
  const message = messageOf(error);
  return /ECONNREFUSED|ERR_CONNECTION_REFUSED|connection refused|could not connect|ECONNRESET|ENOTFOUND|ERR_NAME_NOT_RESOLVED|EHOSTUNREACH|ENETUNREACH|network is unreachable|no route to host|ERR_ADDRESS_UNREACHABLE/i.test(message);
};

/**
 * Replace the origin of `url` with `origin`, keeping its path, query and hash.
 * @param {string} url
 * @param {string} origin
 * @returns {string}
 */
export const withOrigin = (url, origin) => {
  const parsed = new URL(url);
  return origin + parsed.pathname + parsed.search + parsed.hash;
};

/**
 * Choose the route for one pairing. `probe` is asked only when home's last success is old and a
 * probe is due; it answers whether the home address accepts a connection within a second.
 * @param {PairingEndpoints} endpoints
 * @param {{ probe: () => Promise<boolean>, now: number, force?: boolean, lastProbeMs?: number, probeOk?: boolean, onWifi?: boolean }} options
 * @returns {Promise<"home" | "internet">}
 */
export const chooseRoute = async (endpoints, options) => {
  if (endpoints.internet.length === 0) return "home";
  // A home address answers only on a local link (the home's Wi-Fi or a cable): on mobile data it
  // hangs rather than refuses, so with no local link up the internet address is used at once.
  if (options.onWifi === false) return "internet";
  const homeRecent = endpoints.lastHomeMs > 0 && options.now - endpoints.lastHomeMs < HOME_RECENT_MS;
  if (homeRecent && !options.force) return "home";
  const probeDue =
    options.force === true ||
    options.lastProbeMs === undefined ||
    options.lastProbeMs === 0 ||
    options.now - options.lastProbeMs >= PROBE_RETRY_MS;
  if (!probeDue) {
    if (options.probeOk !== undefined) return options.probeOk ? "home" : "internet";
    return endpoints.lastInternetMs > endpoints.lastHomeMs ? "internet" : "home";
  }
  const ok = await options.probe();
  return ok ? "home" : "internet";
};

/** @typedef {{ endpoints: PairingEndpoints, lastProbeMs: number, probeOk: boolean | undefined, seenNetwork: number, seenApp: number, endpointsCheckedMs: number, nowMs: number, recordInternet: string, learnInFlight: Promise<void> | null, learnFailedLogged: boolean }} RouteState */

/** @type {Map<string, RouteState>} */
const states = new Map();
let networkEpoch = 0;

/** @param {string} id @returns {RouteState} */
const stateFor = (id) => {
  const found = states.get(id);
  if (found !== undefined) return found;
  const made = { endpoints: { home: "", internet: "", lastHomeMs: 0, lastInternetMs: 0 }, lastProbeMs: 0, probeOk: undefined, seenNetwork: 0, seenApp: 0, endpointsCheckedMs: 0, nowMs: 0, recordInternet: "", learnInFlight: null, learnFailedLogged: false };
  states.set(id, made);
  return made;
};

/** The shell noticed the phone's network changed: the next request probes home again. */
export const noteNetworkChanged = () => {
  networkEpoch += 1;
};

/** @type {Map<string, number>} */
const appEpochs = new Map();

/**
 * The app showing this computer came back: the next request probes home again.
 * @param {string} id
 */
export const noteAppReturned = (id) => {
  appEpochs.set(id, (appEpochs.get(id) ?? 0) + 1);
};

/** Forget route state (tests). */
export const resetRoutes = () => {
  registeredOrigins.clear();
  states.clear();
  appEpochs.clear();
  networkEpoch = 0;
};

/**
 * Whether the phone may be on its home network: a Wi-Fi or wired link is up. undefined when the
 * reading is not known (a tab, a test), which leaves the route to the probe.
 * @param {{ interfaces?: Array<{ kind?: string, state?: string }> } | null | undefined} network
 * @returns {boolean | undefined}
 */
export const localLinkUp = (network) => {
  if (network === null || network === undefined || !Array.isArray(network.interfaces)) return undefined;
  return network.interfaces.some((link) => (link.kind === "wireless" || link.kind === "wired") && ["routable", "carrier", "up"].includes(String(link.state)));
};

/** Every internet origin registered so far: the backend's set is replaced on each call, so callers that register one pairing must not drop the others'. */
const registeredOrigins = new Set();

/**
 * Ask the backend to allow the pairings' learned internet origins, keeping those registered before
 * (each controller registers its own pairings; the backend replaces its whole set per call).
 * @param {Array<{ url?: string, endpoints?: Partial<PairingEndpoints> }>} pairings
 * @param {(origins: string[]) => Promise<unknown>} [send] what tells the backend (a test's stand-in)
 */
export const registerEndpoints = async (pairings, send) => {
  for (const origin of internetOrigins(pairings)) registeredOrigins.add(origin);
  const origins = [...registeredOrigins];
  try {
    if (send !== undefined) {
      await send(origins);
      return;
    }
    const { backend } = await import("./backend/index.js");
    await backend().call.aiEndpoints(origins);
  } catch {
    // A tab or a test without the backend simply keeps no learned origins.
  }
};

/**
 * Make a fetch for one pairing: each call chooses the route, substitutes that origin, remembers
 * the route that answered, learns the internet address from the host on a successful home request
 * (retrying on the next success until it is known, then at most once an hour), and retries the
 * other route only when the first failed to connect.
 * @param {PairingRecord} pairing
 * @param {(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>} baseFetch
 * @param {{
 *   now?: () => number,
 *   readKey?: () => Promise<KeyPair>,
 *   persist?: (id: string, patch: Partial<PairingEndpoints>) => Promise<unknown>,
 *   register?: (pairing: PairingRecord) => Promise<void>,
 *   learn?: (pairing: PairingRecord) => Promise<string>,
 *   log?: (text: string) => void,
 *   onWifi?: () => boolean | undefined,
 * }} [options]
 * @returns {(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>}
 */
export const routeFetchFor = (pairing, baseFetch, options = {}) => {
  const id = pairing.id;
  const now = options.now ?? (() => Date.now());
  const persist = options.persist ?? (async (key, patch) => {
    try {
      const keys = await import("./carlos-keys.js");
      await keys.updatePairingEndpoints(key, patch);
    } catch {}
  });
  const register = options.register ?? (async (record) => {
    await registerEndpoints([record]);
  });

  /** @param {string} home @returns {Promise<boolean>} */
  const probe = async (home) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    // The backend relay does not stop on abort, so the probe gives up on its own timer: a home address
    // off the home network hangs until the system's connect timeout. The request left behind is
    // harmless (pair/status changes nothing).
    /** @type {Promise<boolean>} */
    const late = new Promise((resolve) => {
      setTimeout(() => resolve(false), PROBE_TIMEOUT_MS);
    });
    try {
      return await Promise.race([
        baseFetch(home.replace(/\/+$/, "") + "/v2/pair/status", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
          signal: controller.signal,
        }).then(
          () => true,
          () => false,
        ),
        late,
      ]);
    } finally {
      clearTimeout(timer);
    }
  };

  /** @param {PairingRecord} record @param {RouteState} state @returns {Promise<void>} */
  const learn = (record, state) => {
    if (state.learnInFlight !== null) return state.learnInFlight;
    if (options.readKey === undefined && options.learn === undefined) return Promise.resolve();
    const unknown = state.endpoints.internet.length === 0;
    const at = now();
    if (!unknown && state.endpointsCheckedMs > 0 && at - state.endpointsCheckedMs < ENDPOINTS_REFRESH_MS) return Promise.resolve();
    const run = (async () => {
      try {
        let internet = "";
        if (options.learn !== undefined) {
          internet = await options.learn(record);
        } else if (options.readKey !== undefined) {
          const [{ pairedEndpoints }, key] = await Promise.all([import("@carlos/ai"), options.readKey()]);
          const answer = await pairedEndpoints({
            url: state.endpoints.home,
            phoneId: record.phoneId,
            staticKey: key,
            hostKey: record.hostKey,
            fetch: baseFetch,
          });
          internet = answer.internet;
        }
        if (internet.length === 0 || originOf(internet).length === 0) {
          throw new Error("the host answered no internet address");
        }
        state.endpointsCheckedMs = now();
        state.learnFailedLogged = false;
        if (internet === state.endpoints.internet) return;
        const previous = state.endpoints.internet;
        state.endpoints = { ...state.endpoints, internet };
        try {
          await persist(id, { internet });
          await register({ ...record, endpoints: state.endpoints });
        } catch (error) {
          state.endpoints = { ...state.endpoints, internet: previous };
          throw error;
        }
      } catch (error) {
        // Retry on the next successful home request; log the failure once per computer.
        state.endpointsCheckedMs = 0;
        if (!state.learnFailedLogged) {
          state.learnFailedLogged = true;
          const name = record.hostName.length > 0 ? record.hostName : id;
          try {
            (options.log ?? (() => {}))(`Could not learn the internet address of ${name}: ${messageOf(error)}`);
          } catch {
            // A logger that throws must not break routing.
          }
        }
      } finally {
        state.learnInFlight = null;
      }
    })();
    state.learnInFlight = run;
    return run;
  };

  /** @type {(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>} */
  return async (input, init) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const state = stateFor(id);
    const fromRecord = endpointsOf(pairing);
    const current = state.endpoints;
    let internet = current.internet;
    if (fromRecord.internet.length > 0 && (state.recordInternet === "" || fromRecord.internet !== state.recordInternet)) {
      internet = fromRecord.internet;
    }
    if (fromRecord.internet.length > 0) state.recordInternet = fromRecord.internet;
    state.endpoints = {
      home: fromRecord.home.length > 0 ? fromRecord.home : current.home,
      internet,
      lastHomeMs: Math.max(fromRecord.lastHomeMs, current.lastHomeMs),
      lastInternetMs: Math.max(fromRecord.lastInternetMs, current.lastInternetMs),
    };
    const endpoints = state.endpoints;
    const at = now();
    const force = state.seenNetwork !== networkEpoch || state.seenApp !== appEpochOf(id);
    if (force) {
      state.seenNetwork = networkEpoch;
      state.seenApp = appEpochOf(id);
    }
    const route = await chooseRoute(endpoints, {
      now: at,
      force,
      onWifi: options.onWifi !== undefined ? options.onWifi() : undefined,
      lastProbeMs: state.lastProbeMs,
      probeOk: state.probeOk,
      probe: async () => {
        const ok = await probe(endpoints.home);
        state.lastProbeMs = at;
        state.probeOk = ok;
        return ok;
      },
    });
    const primaryOrigin = route === "home" ? endpoints.home : endpoints.internet;
    const otherOrigin = route === "home" ? endpoints.internet : endpoints.home;
    const primary = withOrigin(raw, originOf(primaryOrigin));
    let response;
    let answered = route;
    try {
      response = await baseFetch(primary, init);
    } catch (error) {
      if (!isConnectFailure(error) || otherOrigin.length === 0) throw error;
      const other = withOrigin(raw, originOf(otherOrigin));
      response = await baseFetch(other, init);
      answered = route === "home" ? "internet" : "home";
    }
    const answeredAt = now();
    if (answered === "home") {
      state.endpoints = { ...state.endpoints, lastHomeMs: answeredAt };
      await persist(id, { lastHomeMs: answeredAt }).catch(() => undefined);
      void learn(pairing, state);
    } else {
      state.endpoints = { ...state.endpoints, lastInternetMs: answeredAt };
      await persist(id, { lastInternetMs: answeredAt }).catch(() => undefined);
    }
    return response;
  };
};

/** @param {string} id @returns {number} */
const appEpochOf = (id) => appEpochs.get(id) ?? 0;

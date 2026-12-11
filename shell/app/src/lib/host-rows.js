/**
 * @file The models an app in a frame may see, and the filter over Light's store protocol: which
 * models carlOS gives an app, the permission each read and write needs, and the plain refusal for
 * everything else. The model's rows stay the backend's; the host API's channel only carries the
 * frames, and this module decides none of them reach a model the app was not given.
 */

/** @typedef {{ read: string, write: string }} ModelCaps */

/** @typedef {{ action: "open" | "close" } | { action: "forward", name: string, payload: unknown, model: string, capability: string } | { error: string }} Plan */

/** The models carlOS serves to framed apps, and the permission each one's reads and writes need. */
export const MODEL_CAPS = Object.freeze({
  photo: Object.freeze({ read: "photos:read", write: "photos:write" }),
  album: Object.freeze({ read: "music:read", write: "" }),
  track: Object.freeze({ read: "music:read", write: "" }),
  person: Object.freeze({ read: "people:all", write: "" }),
  record: Object.freeze({ read: "people:all", write: "" }),
  link: Object.freeze({ read: "people:all", write: "" }),
  call: Object.freeze({ read: "calls:all", write: "" }),
  conversation: Object.freeze({ read: "messages:all", write: "" }),
  message: Object.freeze({ read: "messages:all", write: "" }),
});

const READ_ACTIONS = new Set(["MODEL:GET", "MODEL:QUERY", "MODEL:COUNT", "MODEL:EXISTS", "MODEL:FACETS"]);
const WRITE_ACTIONS = new Set(["MODEL:ADD", "MODEL:ADD_MANY", "MODEL:EDIT", "MODEL:REMOVE", "MODEL:REMOVE_MANY"]);

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Whether a command asks for related rows anywhere in it (Light's `includes`): a relation reaches
 * another model's rows, which the app's capabilities do not cover, so none is given.
 * @param {unknown} value
 * @param {number} [depth]
 * @returns {boolean}
 */
const asksIncludes = (value, depth = 0) => {
  if (depth > 6 || typeof value !== "object" || value === null) return false;
  if (Array.isArray(value)) return value.some((item) => asksIncludes(item, depth + 1));
  for (const [key, item] of Object.entries(value)) {
    if (key === "includes" && Array.isArray(item) && item.length > 0) return true;
    if (asksIncludes(item, depth + 1)) return true;
  }
  return false;
};

/** The permissions a model's rows need; null when carlOS does not give an app that model. @param {unknown} model @returns {ModelCaps | null} */
export const capsOf = (model) => (typeof model === "string" && Object.prototype.hasOwnProperty.call(MODEL_CAPS, model) ? /** @type {Record<string, ModelCaps>} */ (MODEL_CAPS)[model] : null);

/** Whether a record's `uses` names any capability of a served model. @param {ReadonlyArray<string>} uses @returns {boolean} */
export const usesModels = (uses) => Object.values(MODEL_CAPS).some((caps) => uses.includes(caps.read) || uses.includes(caps.write));

/** Whether a granted list lets the app read a model's rows, and so hear its changes. @param {string} model @param {ReadonlyArray<string>} granted @returns {boolean} */
export const eventAllowed = (model, granted) => {
  const caps = capsOf(model);
  return caps !== null && granted.includes(caps.read);
};

/**
 * What a Light store frame asks for: `open` and `store.close` are answered by the shell; a model
 * command or a store call the app may have is `forward`, with the model and the capability it
 * needs; anything else is an `error`, the reason in plain words.
 * @param {unknown} value
 * @returns {Plan}
 */
export const planOf = (value) => {
  if (!isRecord(value)) return { error: "the store channel takes one rpc frame" };
  if (value["kind"] !== "request" || typeof value["id"] !== "string" || typeof value["name"] !== "string")
    return { error: "the store channel answers requests only" };
  const name = value["name"];
  if (name === "open") return { action: "open" };
  if (name === "store.close") return { action: "close" };
  if (name !== "model" && name !== "store.count" && name !== "store.addMany") return { error: "the store channel does not answer " + name };
  const payload = value["payload"];
  if (!isRecord(payload)) return { error: name + " takes a command" };
  const model = payload["model"];
  const caps = capsOf(model);
  if (caps === null) return { error: "carlOS does not give an app the " + String(model) + " rows" };
  if (asksIncludes(payload)) return { error: "carlOS gives an app no related rows (includes)" };
  if (name === "model") {
    const action = payload["action"];
    if (READ_ACTIONS.has(String(action))) return { action: "forward", name, payload, model: String(model), capability: caps.read };
    if (WRITE_ACTIONS.has(String(action))) {
      if (caps.write.length === 0) return { error: "carlOS does not give an app to change the " + String(model) + " rows" };
      return { action: "forward", name, payload, model: String(model), capability: caps.write };
    }
    return { error: "the store channel does not answer " + String(action) };
  }
  if (name === "store.count") return { action: "forward", name, payload, model: String(model), capability: caps.read };
  if (caps.write.length === 0) return { error: "carlOS does not give an app to change the " + String(model) + " rows" };
  return { action: "forward", name, payload, model: String(model), capability: caps.write };
};

/**
 * Why a forwarded frame is still refused, or null when the app holds the capability it needs.
 * @param {Plan} plan
 * @param {ReadonlyArray<string>} granted
 * @returns {string | null}
 */
export const capabilityRefusal = (plan, granted) => {
  if (!("action" in plan) || plan.action !== "forward") return null;
  return granted.includes(plan.capability) ? null : "the app has not been given " + plan.capability;
};

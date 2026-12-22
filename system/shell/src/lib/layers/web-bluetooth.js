/**
 * @file The app page's `navigator.bluetooth`, the web's standard, written over the host API's
 * `bluetooth.*` calls (docs/bluetooth.md, "Apps: one core, two APIs"). Its code is serialized and
 * run in the app's main world, so it reaches every global through `win` and names nothing from
 * this file.
 */

/** @typedef {{ request: (method: string, args: unknown[]) => Promise<unknown>, on: (name: string, fn: (value: unknown) => void) => () => void }} HostBridge */
/** @typedef {Window & typeof globalThis & { carlos?: HostBridge, BluetoothUUID?: unknown }} LayerWindow */

/**
 * Installs `navigator.bluetooth` and `BluetoothUUID` over `window.carlos`. It does nothing without
 * a host API. It is called in the page as `(${installWebBluetooth.toString()})(window)`, so it must
 * not reference anything outside its own body: every global comes from `win`.
 * @param {LayerWindow} win
 * @returns {void}
 */
export function installWebBluetooth(win) {
  if (win.carlos === undefined || win.carlos === null) return;
  const carlos = win.carlos;

  const Object = win.Object;
  const Map = win.Map;
  const Set = win.Set;
  const ArrayBuffer = win.ArrayBuffer;
  const Uint8Array = win.Uint8Array;
  const DataView = win.DataView;
  const Event = win.Event;
  const EventTarget = win.EventTarget;
  const DOMException = win.DOMException;
  const TypeError = win.TypeError;
  const String = win.String;
  const Number = win.Number;
  const atob = win.atob.bind(win);
  const btoa = win.btoa.bind(win);

  const SUFFIX = "-0000-1000-8000-00805f9b34fb";

  /** @type {Record<string, string>} */
  const SERVICES = {
    generic_access: "1800",
    generic_attribute: "1801",
    device_information: "180a",
    battery_service: "180f",
    heart_rate: "180d",
    health_thermometer: "1809",
    blood_pressure: "1810",
    glucose: "1808",
    cycling_speed_and_cadence: "1816",
    cycling_power: "1818",
    running_speed_and_cadence: "1814",
    weight_scale: "181d",
    body_composition: "181b",
    environmental_sensing: "181a",
    fitness_machine: "1826",
    current_time: "1805",
    user_data: "181c",
    immediate_alert: "1802",
    link_loss: "1803",
    tx_power: "1804",
    pulse_oximeter: "1822",
  };

  /** @type {Record<string, string>} */
  const CHARACTERISTICS = {
    battery_level: "2a19",
    heart_rate_measurement: "2a37",
    body_sensor_location: "2a38",
    heart_rate_control_point: "2a39",
    weight_measurement: "2a9d",
    weight_scale_feature: "2a9e",
    temperature_measurement: "2a1c",
    manufacturer_name_string: "2a29",
    model_number_string: "2a24",
    serial_number_string: "2a25",
    firmware_revision_string: "2a26",
    hardware_revision_string: "2a27",
    software_revision_string: "2a28",
    device_name: "2a00",
    appearance: "2a01",
    csc_measurement: "2a5b",
    cycling_power_measurement: "2a63",
    rsc_measurement: "2a53",
    temperature: "2a6e",
    humidity: "2a6f",
    current_time: "2a2b",
    alert_level: "2a06",
  };

  /** @type {Record<string, string>} */
  const DESCRIPTORS = {
    "gatt.client_characteristic_configuration": "2902",
    "gatt.characteristic_user_description": "2901",
  };

  const has = (/** @type {Record<string, string>} */ table, /** @type {string} */ key) =>
    Object.prototype.hasOwnProperty.call(table, key);

  /**
   * @param {number} value
   * @param {number} width
   * @returns {string}
   */
  const pad = (value, width) => value.toString(16).padStart(width, "0");

  /**
   * A 16-bit or 32-bit number, a 4- or 8-hex-digit string or a full 128-bit string as the lower-case
   * full UUID.
   * @param {unknown} alias
   * @returns {string}
   */
  const canonicalAlias = (alias) => {
    if (typeof alias === "number") {
      if (!Number.isInteger(alias) || alias < 0 || alias > 0xffffffff) throw new TypeError("Invalid Bluetooth UUID: " + String(alias));
      return pad(alias, 8) + SUFFIX;
    }
    if (typeof alias === "string") {
      const lower = alias.toLowerCase();
      if (/^[0-9a-f]{4}$/.test(lower)) return "0000" + lower + SUFFIX;
      if (/^[0-9a-f]{8}$/.test(lower)) return lower + SUFFIX;
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(lower)) return lower;
      throw new TypeError("Invalid Bluetooth UUID: " + alias);
    }
    throw new TypeError("Invalid Bluetooth UUID: " + String(alias));
  };

  /**
   * A standard name in one table, else the alias itself.
   * @param {Record<string, string>} table
   * @param {unknown} alias
   * @returns {string}
   */
  const canonicalIn = (table, alias) => {
    if (typeof alias === "string") {
      const key = alias.toLowerCase();
      if (has(table, key)) return canonicalAlias(table[key]);
    }
    return canonicalAlias(alias);
  };

  /**
   * A standard name in any of the three tables, else the alias itself.
   * @param {unknown} alias
   * @returns {string}
   */
  const canonicalNamed = (alias) => {
    if (typeof alias === "string") {
      const key = alias.toLowerCase();
      if (has(SERVICES, key)) return canonicalAlias(SERVICES[key]);
      if (has(CHARACTERISTICS, key)) return canonicalAlias(CHARACTERISTICS[key]);
      if (has(DESCRIPTORS, key)) return canonicalAlias(DESCRIPTORS[key]);
    }
    return canonicalAlias(alias);
  };

  const BluetoothUUID = {
    /** @param {unknown} name @returns {string} */
    getService: (name) => canonicalIn(SERVICES, name),
    /** @param {unknown} name @returns {string} */
    getCharacteristic: (name) => canonicalIn(CHARACTERISTICS, name),
    /** @param {unknown} name @returns {string} */
    getDescriptor: (name) => canonicalIn(DESCRIPTORS, name),
    /** @param {unknown} alias @returns {string} */
    canonicalUUID: (alias) => canonicalNamed(alias),
  };

  /** @param {string} name @param {string} message @returns {DOMException} */
  const exception = (name, message) => new DOMException(message, name);

  /** @param {unknown} value @returns {Record<string, unknown>} */
  const record = (value) =>
    value !== null && typeof value === "object" ? /** @type {Record<string, unknown>} */ (value) : {};

  /** @param {unknown} value @returns {unknown[]} */
  const listOf = (value) => (Array.isArray(value) ? value : []);

  /** @param {unknown} result @returns {string} */
  const reasonOf = (result) => {
    const answer = record(result);
    return typeof answer.reason === "string" ? answer.reason : "";
  };

  /** @param {unknown} result @param {string} fallback @returns {DOMException} */
  const networkFailure = (result, fallback) => exception("NetworkError", reasonOf(result) || fallback);

  /** @param {unknown} value @returns {Uint8Array} */
  const bytesOf = (value) => {
    const binary = typeof value === "string" ? atob(value) : "";
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };

  /** @param {unknown} value @returns {DataView} */
  const dataViewOf = (value) => {
    const bytes = bytesOf(value);
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  };

  /** @param {unknown} buffer @returns {string} */
  const base64Of = (buffer) => {
    let bytes;
    if (buffer instanceof ArrayBuffer) bytes = new Uint8Array(buffer);
    else if (ArrayBuffer.isView(buffer)) bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    else throw new TypeError("writeValue takes an ArrayBuffer, a TypedArray or a DataView");
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  };

  /** @param {unknown} flags @returns {Record<string, boolean>} */
  const propertiesOf = (flags) => {
    const set = new Set(listOf(flags));
    return {
      broadcast: set.has("broadcast"),
      read: set.has("read"),
      writeWithoutResponse: set.has("write-without-response"),
      write: set.has("write"),
      notify: set.has("notify"),
      indicate: set.has("indicate"),
      authenticatedSignedWrites: set.has("authenticated-signed-writes"),
      reliableWrite: set.has("reliable-write"),
      writableAuxiliaries: set.has("writable-auxiliaries"),
    };
  };

  /**
   * Dispatches an event and calls a handler property, as the web's `on*` attributes do.
   * @param {EventTarget} target
   * @param {Event} event
   * @param {string} handler
   * @returns {void}
   */
  const fire = (target, event, handler) => {
    target.dispatchEvent(event);
    const fn = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (target))[handler];
    if (typeof fn === "function") fn.call(target, event);
  };

  /** @type {Map<string, BluetoothDevice>} */
  const devices = new Map();
  /** The services each picked device was granted, as the pick answered them. @type {Map<string, Set<string>>} */
  const granted = new Map();
  /** @type {Map<string, BluetoothRemoteGATTCharacteristic>} */
  const characteristics = new Map();

  /** @param {string} id @param {unknown} name @returns {BluetoothDevice} */
  const deviceOf = (id, name) => {
    const text = typeof name === "string" ? name : "";
    const existing = devices.get(id);
    if (existing !== undefined) {
      if (text !== "") existing._name = text;
      return existing;
    }
    const device = new BluetoothDevice(id, text);
    devices.set(id, device);
    return device;
  };

  /** @param {string} id @param {string} uuid @returns {boolean} */
  const isAllowed = (id, uuid) => {
    const set = granted.get(id);
    return set !== undefined && set.has(uuid);
  };

  class BluetoothDevice extends EventTarget {
    /**
     * @param {string} id
     * @param {string} name
     */
    constructor(id, name) {
      super();
      this._id = id;
      this._name = name;
      /** @type {BluetoothRemoteGATTServer | null} */
      this._gatt = null;
    }

    get id() {
      return this._id;
    }

    get name() {
      return this._name === "" ? null : this._name;
    }

    get gatt() {
      if (this._gatt === null) this._gatt = new BluetoothRemoteGATTServer(this);
      return this._gatt;
    }

    async forget() {
      await carlos.request("bluetooth.forget", [{ device: this._id }]);
      devices.delete(this._id);
      granted.delete(this._id);
    }
  }

  class BluetoothRemoteGATTServer extends EventTarget {
    /** @param {BluetoothDevice} device */
    constructor(device) {
      super();
      this._device = device;
      this._connected = false;
      /** @type {Record<string, unknown>[]} */
      this._services = [];
    }

    get device() {
      return this._device;
    }

    get connected() {
      return this._connected;
    }

    async connect() {
      const result = await carlos.request("bluetooth.connect", [{ device: this._device.id }]);
      const answer = record(result);
      if (answer.ok !== true) throw networkFailure(result, "the device did not connect");
      this._services = listOf(answer.services).map(record);
      this._connected = true;
      return this;
    }

    disconnect() {
      void carlos.request("bluetooth.disconnect", [{ device: this._device.id }]).catch(() => {});
      this._connected = false;
      fire(this._device, new Event("gattserverdisconnected"), "ongattserverdisconnected");
    }

    /** @param {unknown} uuid @returns {Promise<BluetoothRemoteGATTService>} */
    async getPrimaryService(uuid) {
      const found = await this.getPrimaryServices(uuid);
      return found[0];
    }

    /** @param {unknown} [uuid] @returns {Promise<BluetoothRemoteGATTService[]>} */
    async getPrimaryServices(uuid) {
      if (!this._connected) throw exception("NetworkError", "the device is not connected");
      const wanted = uuid === undefined ? null : BluetoothUUID.getService(uuid);
      if (wanted !== null && !isAllowed(this._device.id, wanted)) {
        throw exception("SecurityError", "Origin is not allowed to access the service. Tip: Add the service UUID to 'optionalServices' in requestDevice() options.");
      }
      /** @type {BluetoothRemoteGATTService[]} */
      const found = [];
      for (const data of this._services) {
        const serviceUuid = canonicalAlias(data.uuid);
        // Only the services the pick granted, whatever else the connect answered.
        if (!isAllowed(this._device.id, serviceUuid)) continue;
        if (wanted !== null && serviceUuid !== wanted) continue;
        found.push(new BluetoothRemoteGATTService(this, data, serviceUuid));
      }
      if (wanted !== null && found.length === 0) throw exception("NotFoundError", "no such service");
      return found;
    }
  }

  class BluetoothRemoteGATTService extends EventTarget {
    /**
     * @param {BluetoothRemoteGATTServer} server
     * @param {Record<string, unknown>} data
     * @param {string} uuid
     */
    constructor(server, data, uuid) {
      super();
      this._server = server;
      this._uuid = uuid;
      /** @type {Record<string, unknown>[]} */
      this._characteristics = listOf(data.characteristics).map(record);
    }

    get uuid() {
      return this._uuid;
    }

    get isPrimary() {
      return true;
    }

    get device() {
      return this._server.device;
    }

    /** @param {unknown} uuid @returns {Promise<BluetoothRemoteGATTCharacteristic>} */
    async getCharacteristic(uuid) {
      const found = await this.getCharacteristics(uuid);
      return found[0];
    }

    /** @param {unknown} [uuid] @returns {Promise<BluetoothRemoteGATTCharacteristic[]>} */
    async getCharacteristics(uuid) {
      if (!this._server.connected) throw exception("NetworkError", "the device is not connected");
      const wanted = uuid === undefined ? null : BluetoothUUID.getCharacteristic(uuid);
      /** @type {BluetoothRemoteGATTCharacteristic[]} */
      const found = [];
      for (const data of this._characteristics) {
        const characteristicUuid = canonicalAlias(data.uuid);
        if (wanted !== null && characteristicUuid !== wanted) continue;
        found.push(characteristicOf(this, data, characteristicUuid));
      }
      if (wanted !== null && found.length === 0) throw exception("NotFoundError", "no such characteristic");
      return found;
    }
  }

  /**
   * @param {BluetoothRemoteGATTService} service
   * @param {Record<string, unknown>} data
   * @param {string} uuid
   * @returns {BluetoothRemoteGATTCharacteristic}
   */
  const characteristicOf = (service, data, uuid) => {
    const key = service.device.id + "|" + service.uuid + "|" + uuid;
    const existing = characteristics.get(key);
    if (existing !== undefined) return existing;
    const characteristic = new BluetoothRemoteGATTCharacteristic(service, uuid, data.properties);
    characteristics.set(key, characteristic);
    return characteristic;
  };

  class BluetoothRemoteGATTCharacteristic extends EventTarget {
    /**
     * @param {BluetoothRemoteGATTService} service
     * @param {string} uuid
     * @param {unknown} properties
     */
    constructor(service, uuid, properties) {
      super();
      this._service = service;
      this._uuid = uuid;
      this._properties = propertiesOf(properties);
      /** @type {DataView | null} */
      this._value = null;
    }

    get service() {
      return this._service;
    }

    get uuid() {
      return this._uuid;
    }

    get properties() {
      return this._properties;
    }

    get value() {
      return this._value;
    }

    async readValue() {
      const result = await carlos.request("bluetooth.read", [{
        device: this._service.device.id,
        service: this._service.uuid,
        characteristic: this._uuid,
      }]);
      const answer = record(result);
      if (answer.ok !== true) throw networkFailure(result, "the value could not be read");
      const view = dataViewOf(answer.value);
      this._value = view;
      fire(this, new Event("characteristicvaluechanged"), "oncharacteristicvaluechanged");
      return view;
    }

    /** @param {unknown} buffer @returns {Promise<void>} */
    async writeValue(buffer) {
      return this._write(buffer, this._properties.write === true);
    }

    /** @param {unknown} buffer @returns {Promise<void>} */
    async writeValueWithResponse(buffer) {
      return this._write(buffer, true);
    }

    /** @param {unknown} buffer @returns {Promise<void>} */
    async writeValueWithoutResponse(buffer) {
      return this._write(buffer, false);
    }

    /**
     * @param {unknown} buffer
     * @param {boolean} response
     * @returns {Promise<void>}
     */
    async _write(buffer, response) {
      const value = base64Of(buffer);
      const result = await carlos.request("bluetooth.write", [{
        device: this._service.device.id,
        service: this._service.uuid,
        characteristic: this._uuid,
        value,
        response,
      }]);
      if (record(result).ok !== true) throw networkFailure(result, "the value could not be written");
    }

    async startNotifications() {
      const result = await carlos.request("bluetooth.notify", [{
        device: this._service.device.id,
        service: this._service.uuid,
        characteristic: this._uuid,
        on: true,
      }]);
      if (record(result).ok !== true) throw networkFailure(result, "notifications could not start");
      return this;
    }

    async stopNotifications() {
      const result = await carlos.request("bluetooth.notify", [{
        device: this._service.device.id,
        service: this._service.uuid,
        characteristic: this._uuid,
        on: false,
      }]);
      if (record(result).ok !== true) throw networkFailure(result, "notifications could not stop");
      return this;
    }

    async getDescriptor() {
      throw exception("NotSupportedError", "descriptors are not supported");
    }

    async getDescriptors() {
      throw exception("NotSupportedError", "descriptors are not supported");
    }
  }

  let listening = false;

  const ensureListeners = () => {
    if (listening) return;
    listening = true;
    carlos.on("bluetooth.value", (value) => {
      const event = record(value);
      const id = typeof event.device === "string" ? event.device : "";
      const characteristic = characteristics.get(
        id + "|" + canonicalAlias(event.service) + "|" + canonicalAlias(event.characteristic),
      );
      if (characteristic === undefined) return;
      characteristic._value = dataViewOf(event.value);
      fire(characteristic, new Event("characteristicvaluechanged", { bubbles: true }), "oncharacteristicvaluechanged");
    });
    carlos.on("bluetooth.disconnected", (value) => {
      const event = record(value);
      const id = typeof event.device === "string" ? event.device : "";
      const device = devices.get(id);
      if (device === undefined) return;
      const server = device.gatt;
      server._connected = false;
      fire(device, new Event("gattserverdisconnected"), "ongattserverdisconnected");
    });
  };

  class Bluetooth extends EventTarget {
    async getAvailability() {
      return true;
    }

    /** @param {unknown} options @returns {Promise<BluetoothDevice>} */
    async requestDevice(options) {
      ensureListeners();
      if (options === null || typeof options !== "object") throw new TypeError("requestDevice takes an options object");
      const given = /** @type {Record<string, unknown>} */ (options);
      const filters = given.filters;
      const acceptAll = given.acceptAllDevices === true;
      const hasFilters = Array.isArray(filters) && filters.length > 0;
      if (acceptAll === hasFilters) throw new TypeError("requestDevice takes filters or acceptAllDevices, not both");
      if (filters !== undefined && filters !== null && !Array.isArray(filters)) throw new TypeError("filters must be an array");

      /** @type {string[]} */
      const services = [];
      /** @type {unknown} */
      let name;
      /** @type {unknown} */
      let namePrefix;
      if (hasFilters) {
        for (const item of /** @type {unknown[]} */ (filters)) {
          const filter = record(item);
          const own = filter.services;
          if (own !== undefined && own !== null && !Array.isArray(own)) throw new TypeError("a filter's services must be an array");
          for (const service of listOf(own)) {
            const uuid = BluetoothUUID.getService(service);
            if (!services.includes(uuid)) services.push(uuid);
          }
          if (name === undefined && filter.name !== undefined) name = filter.name;
          if (namePrefix === undefined && filter.namePrefix !== undefined) namePrefix = filter.namePrefix;
        }
      }

      /** @type {string[]} */
      const optional = [];
      const optionalGiven = given.optionalServices;
      if (optionalGiven !== undefined && optionalGiven !== null && !Array.isArray(optionalGiven)) {
        throw new TypeError("optionalServices must be an array");
      }
      for (const service of listOf(optionalGiven)) {
        const uuid = BluetoothUUID.getService(service);
        if (!optional.includes(uuid)) optional.push(uuid);
      }

      /** @type {Record<string, unknown>} */
      const payload = { services: services, optionalServices: optional, all: acceptAll };
      if (typeof name === "string") payload.name = name;
      if (typeof namePrefix === "string") payload.namePrefix = namePrefix;

      /** @type {unknown} */
      let result;
      try {
        result = await carlos.request("bluetooth.pick", [payload]);
      } catch (error) {
        const message = error !== null && typeof error === "object" && "message" in error
          ? String(/** @type {{ message: unknown }} */ (error).message)
          : String(error);
        const lower = message.toLowerCase();
        if (lower.includes("bluetooth") && (lower.includes("declar") || lower.includes("refus") || lower.includes("permission") || lower.includes("not allowed") || lower.includes("may not"))) {
          throw exception("SecurityError", message);
        }
        throw exception("NotFoundError", message);
      }

      const picked = record(result).device;
      if (picked === null || picked === undefined) throw exception("NotFoundError", "User cancelled the requestDevice() chooser.");
      const info = record(picked);
      const id = typeof info.id === "string" ? info.id : "";
      if (id === "") throw exception("NotFoundError", "User cancelled the requestDevice() chooser.");
      const device = deviceOf(id, info.name);

      granted.set(id, new Set(listOf(info.services).map((service) => canonicalAlias(service))));
      return device;
    }

    async getDevices() {
      ensureListeners();
      const result = await carlos.request("bluetooth.devices", [{}]);
      /** @type {BluetoothDevice[]} */
      const found = [];
      for (const item of listOf(result)) {
        const info = record(item);
        const id = typeof info.id === "string" ? info.id : "";
        if (id === "") continue;
        // The backend answers the services this device was granted; the layer uses exactly those.
        granted.set(id, new Set(listOf(info.services).map((service) => canonicalAlias(service))));
        found.push(deviceOf(id, info.name));
      }
      return found;
    }
  }

  Object.defineProperty(win.navigator, "bluetooth", {
    configurable: true,
    enumerable: true,
    value: new Bluetooth(),
  });
  Object.defineProperty(win, "BluetoothUUID", {
    configurable: true,
    enumerable: true,
    writable: true,
    value: BluetoothUUID,
  });
}

/** The main-world code a frame runs for an app that declares the `bluetooth` use. */
export const WEB_BLUETOOTH_LAYER = "(" + installWebBluetooth.toString() + ")(window);";

/** @type {import("./index.js").Layer} */
export const webBluetooth = {
  name: "web-bluetooth",
  descriptorName: "carlos-host-api",
  world: "main",
  runAt: "document-start",
  allFrames: false,
  matchAboutBlank: false,
  kinds: ["app", "component", "preview"],
  bundle: "host",
  uses: "bluetooth",
  replaces: ["navigator.bluetooth", "BluetoothUUID"],
  wraps: [],
  listens: [],
  answers: "window.carlos",
  source: () => WEB_BLUETOOTH_LAYER,
};

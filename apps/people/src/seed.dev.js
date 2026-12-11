/**
 * @file Demo people for `light serve` and the tests. `light build` leaves this file out, so carlOS
 * always reads the shell's own `person`, `record` and `link` rows.
 */

const now = Date.UTC(2026, 11, 8, 10, 0, 0);

/** @type {import("../src/lib/people.js").Person[]} */
const people = [
  { id: "p-jane", name: "Jane Doe", sortName: "Doe Jane", picture: "", favorite: true, birthday: "1990-03-14", notes: "Prefers WhatsApp.", me: true, createdAt: now, updatedAt: now },
  { id: "p-bruno", name: "Bruno Lima", sortName: "Lima Bruno", picture: "", favorite: false, birthday: "", notes: "", me: false, createdAt: now, updatedAt: now },
  { id: "p-camila", name: "Camila Rocha", sortName: "Rocha Camila", picture: "", favorite: true, birthday: "", notes: "", me: false, createdAt: now, updatedAt: now },
  { id: "p-dentist", name: "Dentist", sortName: "Dentist", picture: "", favorite: false, birthday: "", notes: "", me: false, createdAt: now, updatedAt: now },
  { id: "p-ana", name: "Ana Souza", sortName: "Souza Ana", picture: "", favorite: false, birthday: "1988-07-02", notes: "Allergic to shellfish.", me: false, createdAt: now, updatedAt: now },
];

/** @type {import("../src/lib/people.js").RecordRow[]} */
const records = [
  { id: "r-jane", source: "phone", sourceId: "jane", person: "p-jane", name: "Jane Doe", handles: [{ kind: "tel", value: "+552155500100", label: "mobile" }], emails: [{ value: "jane@example.com", label: "home" }], picture: "", birthday: "1990-03-14", notes: "", etag: "", updatedAt: now },
  { id: "r-bruno", source: "vcf", sourceId: "bruno", person: "p-bruno", name: "Bruno Lima", handles: [{ kind: "tel", value: "+552155500177", label: "mobile" }], emails: [{ value: "bruno@example.com", label: "work" }], picture: "", birthday: "", notes: "", etag: "", updatedAt: now },
  { id: "r-camila", source: "carddav:google", sourceId: "camila", person: "p-camila", name: "Camila Rocha", handles: [{ kind: "tel", value: "+551155500123", label: "mobile" }], emails: [{ value: "camila@example.com", label: "home" }], picture: "", birthday: "", notes: "", etag: "", updatedAt: now },
  { id: "r-dentist", source: "phone", sourceId: "dentist", person: "p-dentist", name: "Dentist", handles: [{ kind: "tel", value: "+552155500190", label: "work" }], emails: [], picture: "", birthday: "", notes: "", etag: "", updatedAt: now },
  { id: "r-ana", source: "carddav:google", sourceId: "ana", person: "p-ana", name: "Ana Souza", handles: [{ kind: "tel", value: "+552155500142", label: "mobile" }, { kind: "tel", value: "+552155500101", label: "home" }], emails: [{ value: "ana.souza@example.com", label: "home" }], picture: "", birthday: "1988-07-02", notes: "", etag: "", updatedAt: now },
];

/** @type {import("../src/lib/people.js").LinkRow[]} */
const links = records.map((entry) => ({ id: "l-" + entry.id, person: entry.person, record: entry.id, kind: "same" }));

export default { person: people, record: records, link: links };

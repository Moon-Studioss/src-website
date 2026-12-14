// Self-check, run with: node src/lib/projects.check.ts
import assert from "node:assert/strict";
import { cleanProject, formHref, photoProblem, pickNext, tagOf, uploadKey, type ProjectInput } from "./projects.ts";

const ok: ProjectInput = { level: "stem", title: "  Solar Tracker ", description: "Follows the sun.", category: "model", tag: " ", image: "" };
const err = (o: object) => "error" in cleanProject({ ...ok, ...o } as ProjectInput);

assert.deepEqual(cleanProject(ok), { data: { level: "stem", title: "Solar Tracker", description: "Follows the sun.", category: "model", tag: null, image: null } });
assert.ok(!err({ image: "https://example.com/a.jpg", tag: "Robotics" }));
for (const bad of [{ level: "phd" }, { title: " " }, { description: "" }, { category: "toString" }, { title: "x".repeat(61) }, { image: "javascript:alert(1)" }, { image: "photo.jpg" }, { title: 5 }]) assert.ok(err(bad), JSON.stringify(bad));

// Photos: 2MB exactly is fine, one byte more is not; only our own uploads have a key to delete
const MB = 1024 * 1024, jpg = (size: number) => photoProblem({ size, type: "image/jpeg" });
assert.equal(jpg(2 * MB), undefined);
assert.equal(jpg(2 * MB + 1), "This photo is 2.1MB. Choose one up to 2MB.");
assert.equal(photoProblem({ size: 10, type: "image/svg+xml" }), "Choose a JPG, PNG or WebP photo.");
assert.deepEqual(["https://abc123.ufs.sh/f/Key-1_x.jpg", "https://utfs.io/f/k2", "https://example.com/f/k3", "https://evil.com/?https://a.ufs.sh/f/k4", "", null].map(uploadKey), ["Key-1_x.jpg", "k2", undefined, undefined, undefined, undefined]);

// Idea machine: never the same one twice in a row, works with a single project, nothing to show when there are none
const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}` }));
for (const n of [2, 3, 7]) {
  let seen: string[] = [];
  for (let i = 0; i < 200; i++) { const next = pickNext(ids(n), seen)!; assert.notEqual(next.id, seen[0]); seen = [next.id, ...seen]; }
  assert.equal(new Set(seen).size, n); // and every one gets its turn
}
assert.equal(pickNext(ids(1), ["p0"])?.id, "p0");
assert.equal(pickNext([], []), undefined);
assert.deepEqual([tagOf({ tag: "Robotics", category: "iot" }), tagOf({ tag: null, category: "model" })], ["Robotics", "Working Model"]);

// Link to the request form: everything arrives as written, whatever the owner typed. The form has no "model" category.
const sent = { title: "R&D + 50% = fun?", description: "Line 1\nतारा #2 & more", category: "iot" };
assert.deepEqual(Object.fromEntries(new URL(formHref(sent), "https://x.y").searchParams), sent);
assert.deepEqual(["model", "nope"].map((category) => new URL(formHref({ ...sent, category }), "https://x.y").searchParams.get("category")), ["unsure", "unsure"]);

console.log("projects.check: ok");

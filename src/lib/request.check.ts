// Self-check for request.ts and upload-sign.ts. Run: node src/lib/request.check.ts
import assert from "node:assert/strict";
process.env.JWT_SECRET = "test-secret";
const { cleanRequest } = await import("./request.ts");
const { isStamped, stampFile } = await import("./upload-sign.ts");

const ok = { category: "iot", title: " ROBOT ", description: "d", deliverable: "prototype", techNotes: "", deadline: "2027-01-15", budgetBand: "not-sure", files: [], studentName: "A", college: "B", phone: "9876543210", whatsapp: "", email: "Me@X.com", extraNotes: "", branchAnswers: { needsLogin: "Yes" } };
const error = (patch: object) => (cleanRequest({ ...ok, ...patch }) as { error?: string }).error;

const good = cleanRequest(ok);
assert.ok("data" in good && good.data);
assert.deepEqual([good.data.title, good.data.email, good.data.whatsapp, good.data.techNotes, good.data.category], ["ROBOT", "me@x.com", "9876543210", null, "iot"]);
assert.equal((cleanRequest({ ...ok, category: "<script>" }) as typeof good).data!.category, "unsure");

for (const patch of [{ title: "" }, { title: 5 }, { description: "x".repeat(10_001) }, { phone: "123" }, { phone: { a: 1 } }, { email: "nope" }, { deliverable: "x" }, { budgetBand: "toString" }, { deadline: "not-a-date" }, { deadline: "2027-02-31" }])
  assert.ok(error(patch), JSON.stringify(patch).slice(0, 60));
for (const junk of [null, undefined, "x", 5, []]) assert.ok("error" in cleanRequest(junk));

// Files: only with our stamp, and the stamp fits one file only
const file = { key: "k1", url: "https://a.ufs.sh/f/k1", name: "a.pdf", size: 10, stamp: stampFile("k1", "https://a.ufs.sh/f/k1") };
assert.equal(error({ files: [file] }), undefined);
for (const bad of [{ ...file, stamp: "" }, { ...file, key: "k2" }, { ...file, url: "javascript:alert(1)" }, { key: "k1", url: file.url }, null]) {
  assert.equal(isStamped(bad), false);
  assert.ok(error({ files: [bad] }));
}
assert.ok(error({ files: [file, file] }));
console.log("request.check: ok");

// Self-check for request.ts and upload-sign.ts. Run: node src/lib/request.check.ts
import assert from "node:assert/strict";
process.env.JWT_SECRET = "test-secret";
const { cleanRequest } = await import("./request.ts");
const { isStamped, stampFile } = await import("./upload-sign.ts");

const ok = { category: "eng", title: " ROBOT ", description: "d", needs: ["software", "ppt"], techNotes: "", deadline: "2027-01-15", budgetBand: "3000-6000", files: [], studentName: "A", college: "B", phone: "9876543210", whatsapp: "", email: "Me@X.com", extraNotes: "", branchAnswers: {} };
const school = { ...ok, category: "stem", needs: ["model", "chart"], budgetBand: "under-500", email: "", branchAnswers: { class: "9" } };
const error = (patch: object) => (cleanRequest({ ...ok, ...patch }) as { error?: string }).error;

const good = cleanRequest(ok);
assert.ok("data" in good && good.data);
assert.deepEqual([good.data.title, good.data.email, good.data.whatsapp, good.data.techNotes, good.data.category, good.data.deliverable], ["ROBOT", "me@x.com", "9876543210", null, "eng", "software,ppt"]);
// Old links and drafts carry a project type: those were all college students
for (const category of ["iot", "<script>", undefined]) assert.equal((cleanRequest({ ...ok, category }) as typeof good).data!.category, "eng");

// School: email may be empty, class is needed, and only the school lists count
const kid = cleanRequest(school) as typeof good;
assert.deepEqual([kid.data!.category, kid.data!.deliverable, kid.data!.email, kid.data!.budgetBand], ["stem", "model,chart", "", "under-500"]);
for (const patch of [{ branchAnswers: {} }, { branchAnswers: { class: "13" } }, { budgetBand: "3000-6000" }, { needs: ["software"] }, { email: "nope" }])
  assert.ok((cleanRequest({ ...school, ...patch }) as { error?: string }).error, JSON.stringify(patch));

for (const patch of [{ title: "" }, { title: 5 }, { description: "x".repeat(10_001) }, { phone: "123" }, { phone: { a: 1 } }, { email: "nope" }, { email: "" }, { needs: [] }, { needs: ["x"] }, { needs: "software" }, { needs: ["model"] }, { budgetBand: "under-500" }, { budgetBand: "toString" }, { deadline: "not-a-date" }, { deadline: "2027-02-31" }])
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

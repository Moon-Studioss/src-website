// Self-check for password.ts. Run: node src/lib/password.check.ts
import assert from "node:assert/strict";
import { checkPassword, hashPassword, isHashed } from "./password.ts";

const stored = await hashPassword("Correct horse 1");
assert.ok(isHashed(stored) && !stored.includes("horse"));
assert.notEqual(stored, await hashPassword("Correct horse 1")); // own salt every time
assert.equal(await checkPassword("Correct horse 1", stored), true);
assert.equal(await checkPassword("correct horse 1", stored), false);
assert.equal(await checkPassword("", stored), false);
assert.equal(await checkPassword(stored, stored), false); // the stored text itself is not a way in
// Plain text from before: still works once, and is recognised as not scrambled yet
assert.equal(isHashed("old-pass#1"), false);
assert.equal(await checkPassword("old-pass#1", "old-pass#1"), true);
assert.equal(await checkPassword("old-pass#2", "old-pass#1"), false);
console.log("password.check: ok");

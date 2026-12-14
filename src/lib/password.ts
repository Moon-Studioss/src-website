import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// The admin password is stored scrambled (scrypt): the database alone is not enough to log in.
const COST: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const run = (password: string, salt: Buffer) =>
  new Promise<Buffer>((ok, fail) => scrypt(password.normalize("NFKC"), salt, 32, COST, (e, key) => (e ? fail(e) : ok(key))));

export const isHashed = (stored: string) => /^scrypt:[0-9a-f]{32}:[0-9a-f]{64}$/.test(stored);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${(await run(password, salt)).toString("hex")}`;
}

/** Also accepts a password stored as plain text before December 2026; the login scrambles that one as soon as it is used. */
export async function checkPassword(password: string, stored: string) {
  if (isHashed(stored)) {
    const [, salt, hash] = stored.split(":");
    return timingSafeEqual(await run(password, Buffer.from(salt, "hex")), Buffer.from(hash, "hex"));
  }
  const digest = (v: string) => createHash("sha256").update(v).digest(); // same length, so the compare takes the same time
  return timingSafeEqual(digest(password), digest(stored));
}

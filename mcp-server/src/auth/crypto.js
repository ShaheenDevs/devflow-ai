import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
const KEY_BYTES = 32;
export function createOpaqueValue(bytes = 32) {
  if (!Number.isInteger(bytes) || bytes < 16 || bytes > 128) throw new TypeError("Random value length must be between 16 and 128 bytes.");
  return randomBytes(bytes).toString("base64url");
}
export function createPkceChallenge(verifier) {
  if (typeof verifier !== "string" || verifier.length < 43 || verifier.length > 128 || !/^[A-Za-z0-9._~-]+$/.test(verifier)) throw new TypeError("Invalid PKCE code verifier.");
  return createHash("sha256").update(verifier, "ascii").digest("base64url");
}
export function verifyPkceChallenge(verifier, expectedChallenge) {
  if (typeof expectedChallenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(expectedChallenge)) return false;
  let actual;
  try { actual = Buffer.from(createPkceChallenge(verifier), "ascii"); } catch { return false; }
  const expected = Buffer.from(expectedChallenge, "ascii");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function readKey(encodedKey) {
  if (typeof encodedKey !== "string" || !/^[A-Za-z0-9+/]{43}=$/.test(encodedKey)) throw new Error("TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  const key = Buffer.from(encodedKey, "base64");
  if (key.length !== KEY_BYTES || key.toString("base64") !== encodedKey) throw new Error("TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  return key;
}
export function encryptSecret(plaintext, encodedKey) {
  if (typeof plaintext !== "string" || plaintext.length === 0) throw new TypeError("Secret must be a non-empty string.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", readKey(encodedKey), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}
export function decryptSecret(envelope, encodedKey) {
  if (typeof envelope !== "string") throw new TypeError("Invalid encrypted secret.");
  const parts = envelope.split(".");
  if (parts.length !== 4 || parts[0] !== "v1" || !parts.slice(1).every((part) => /^[A-Za-z0-9_-]+$/.test(part))) throw new Error("Unsupported encrypted secret format.");
  const [, ivPart, tagPart, ciphertextPart] = parts;
  const iv = Buffer.from(ivPart, "base64url");
  const tag = Buffer.from(tagPart, "base64url");
  const ciphertext = Buffer.from(ciphertextPart, "base64url");
  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) throw new Error("Invalid encrypted secret payload.");
  const decipher = createDecipheriv("aes-256-gcm", readKey(encodedKey), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

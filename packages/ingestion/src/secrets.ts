import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
export function encryptCredential(
  value: string,
  keyHex: string,
  organizationId: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(keyHex))
    throw new Error("Invalid credential encryption key");
  const nonce = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(keyHex, "hex"),
    nonce,
  );
  cipher.setAAD(Buffer.from(organizationId));
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  return [
    "v1",
    nonce.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex"),
  ].join(".");
}
export function decryptCredential(
  value: string,
  keyHex: string,
  organizationId: string,
) {
  const [version, nonce, tag, data] = value.split(".");
  if (
    version !== "v1" ||
    !nonce ||
    !tag ||
    !data ||
    !/^[a-f0-9]{64}$/i.test(keyHex)
  )
    throw new Error("Invalid encrypted credential");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(keyHex, "hex"),
    Buffer.from(nonce, "hex"),
  );
  decipher.setAAD(Buffer.from(organizationId));
  decipher.setAuthTag(Buffer.from(tag, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

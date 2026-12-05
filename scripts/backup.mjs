import { spawn } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { open, mkdtemp, rm, rename } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { pipeline } from "node:stream/promises";

const [mode, path] = process.argv.slice(2);
if (!["backup", "restore"].includes(mode) || !path)
  throw new Error("Usage: node scripts/backup.mjs backup|restore FILE");
if (
  !process.env.DATABASE_URL ||
  !/^[a-f0-9]{64}$/i.test(process.env.BACKUP_KEY ?? "")
)
  throw new Error(
    "DATABASE_URL and a 64-character hex BACKUP_KEY are required",
  );
const key = Buffer.from(process.env.BACKUP_KEY, "hex");
function run(command, args) {
  const p = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"] });
  let stderr = "";
  p.stderr.on("data", (d) => {
    stderr += d;
  });
  const done = new Promise((resolve, reject) => {
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              `${command} failed (${code}); check database permissions and connectivity`,
            ),
          ),
    );
  });
  return { p, done };
}
if (mode === "backup") {
  const destination = resolve(path);
  const directory = await mkdtemp(join(dirname(destination), ".ei-backup-"));
  const temporary = join(directory, "encrypted");
  try {
    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, nonce);
    cipher.setAAD(Buffer.from("EIB1"));
    const { p, done } = run("pg_dump", [
      "--no-owner",
      "--no-acl",
      "--format=custom",
      process.env.DATABASE_URL,
    ]);
    p.stdin.end();
    const out = createWriteStream(temporary, { mode: 0o600 });
    out.write(Buffer.concat([Buffer.from("EIB1"), nonce]));
    await Promise.all([pipeline(p.stdout, cipher, out), done]);
    const file = await open(temporary, "a");
    try {
      await file.write(cipher.getAuthTag());
    } finally {
      await file.close();
    }
    await rename(temporary, destination);
    console.log("Encrypted backup written");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
} else {
  const directory = await mkdtemp(join(tmpdir(), "ei-restore-"));
  const plain = join(directory, "dump");
  try {
    const file = await open(path, "r");
    const stat = await file.stat();
    if (stat.size < 32) throw new Error("Invalid backup");
    const header = Buffer.alloc(16),
      tag = Buffer.alloc(16);
    await file.read(header, 0, 16, 0);
    await file.read(tag, 0, 16, stat.size - 16);
    await file.close();
    if (header.subarray(0, 4).toString() !== "EIB1")
      throw new Error("Unknown backup format");
    const decipher = createDecipheriv("aes-256-gcm", key, header.subarray(4));
    decipher.setAAD(Buffer.from("EIB1"));
    decipher.setAuthTag(tag);
    // Fully authenticate before any database mutation. Restore into an empty database only.
    await pipeline(
      createReadStream(path, { start: 16, end: stat.size - 17 }),
      decipher,
      createWriteStream(plain, { mode: 0o600 }),
    );
    const { p, done } = run("pg_restore", [
      "--exit-on-error",
      "--single-transaction",
      "--no-owner",
      "--no-acl",
      "--dbname",
      process.env.DATABASE_URL,
      plain,
    ]);
    p.stdin.end();
    p.stdout.resume();
    await done;
    console.log("Backup authenticated and restored");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

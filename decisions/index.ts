import { randomUUID } from "node:crypto";
import { link, mkdir, open, readdir, readFile, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";

const name = (version: number) => String(version).padStart(16, "0") + ".json";

async function syncDirectory(path: string) {
  const fd = await open(path, "r");
  try {
    await fd.sync();
  } finally {
    await fd.close();
  }
}

/**
 * A revision is published by linking a complete, synced file into a slot
 * whose name is unique for the next revision. Never rename over a winner.
 * Keep committed revisions immutable, including during recovery.
 */
export class FilesystemDecisionStore {
  readonly backend = "filesystem";
  readonly maxBytes = 8 * 1024 * 1024;
  readonly #root: string;

  /** Use an existing, application-owned directory on one local POSIX volume. */
  constructor(directory: string) {
    if (!directory) throw new TypeError("A directory is required");
    this.#root = resolve(directory);
  }

  #directory(scope: string) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,95}$/.test(scope)) throw new TypeError("Invalid scope");
    // Hex preserves case distinctions even on case-insensitive volumes.
    return join(this.#root, "scope-" + Buffer.from(scope).toString("hex"));
  }

  async #latest(path: string) {
    const names = await readdir(path);
    let last = 0;
    for (const file of names) {
      if (file.startsWith(".writing-")) continue;
      if (!/^\d{16}\.json$/.test(file)) throw new Error("Unexpected decision file");
      const v = Number(file.slice(0, 16));
      if (!Number.isSafeInteger(v) || v < 1) throw new Error("Invalid revision");
      last = Math.max(last, v);
    }
    return last;
  }

  async load(scope: string) {
    const path = this.#directory(scope);
    let latest: number;
    try {
      latest = await this.#latest(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      // A missing root is an operator error, not a new scope.
      const root = await open(this.#root, "r");
      await root.close();
      return null;
    }
    return latest === 0 ? null : this.revision(scope, latest);
  }

  async revision(scope: string, version: number) {
    if (!Number.isSafeInteger(version) || version < 1) throw new RangeError("Invalid revision");
    const file = join(this.#directory(scope), name(version));
    return { token: String(version), body: await readFile(file, "utf8") };
  }

  async commit(scope: string, token: string | null, body: string) {
    const path = this.#directory(scope);
    const expected = token === null ? 0 : Number(token);
    if (
      token !== null &&
      (!Number.isSafeInteger(expected) ||
        expected < 1 ||
        String(expected) !== token ||
        expected >= Number.MAX_SAFE_INTEGER)
    ) {
      throw new TypeError("Invalid revision");
    }
    if (!body || Buffer.byteLength(body) > this.maxBytes)
      throw new RangeError("Invalid image size");
    if (token === null) {
      try {
        await mkdir(path, { mode: 0o700 });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      }
      await syncDirectory(this.#root);
    }
    if ((await this.#latest(path)) !== expected) return false;
    const temp = join(path, ".writing-" + randomUUID());
    const file = await open(temp, "wx", 0o600);
    try {
      try {
        await file.writeFile(body, "utf8");
        await file.sync();
      } finally {
        await file.close();
      }
      try {
        await link(temp, join(path, name(expected + 1)));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
        throw error;
      }
      await syncDirectory(path);
      return true;
    } finally {
      await unlink(temp);
    }
  }
}

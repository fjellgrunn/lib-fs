import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createContainedFilesystemLibrary2 } from "@fjell/lib-fs";

const root = await mkdtemp(join(tmpdir(), "fjell-"));
try {
  const { operations } = createContainedFilesystemLibrary2(
    "entry", ["statement", "account"], ["entries", "statements", "accounts"],
    { globalDirectory: root, autoCreateDirectories: true }
  );
  const key = {
    kt: "entry", pk: 0,
    loc: [{ kt: "statement", lk: 3 }, { kt: "account", lk: "A" }]
  };
  await operations.create({ cents: 1250 }, { key });
  console.log((await operations.get(key)).cents);
} finally {
  await rm(root, { recursive: true });
}

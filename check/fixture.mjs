import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FilesystemDecisionStore } from "@fjell/lib-fs/decisions";

export async function fixture(t, _dialect, run) {
  const root = run?.dir ?? (await mkdtemp(join(tmpdir(), "fjell-file-")));
  if (!run) t.after(() => rm(root, { recursive: true, force: true }));
  const open = () => new FilesystemDecisionStore(root);
  return { store: open(), reopen: open, root };
}

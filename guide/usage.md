# Will a repeated create overwrite shirt 7?

[@fjell/lib-fs@5.0.1](https://www.npmjs.com/package/@fjell/lib-fs/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/lib-fs/tree/0a0c2c0aad95726b12854fa537a1c7c0599caab7) · [field guide](https://getfjell.com/lib-fs.html?language=typescript)

A temporary directory holds registration zero under Harbor’s 2026 season. The second create has a different shirt. The native EEXIST cause is checked and the original key and shirt are read back.

## Run with a checked lockfile

Use Node.js 22.14+ or 24. In a fresh parent directory run the following. The lab's checkout contains all sixteen exercises. The standalone variant below installs just this example’s inputs.

~~~sh
git clone --depth 1 --branch v0.1.0 https://github.com/fjellgrunn/example-node.git fjell-node-lab
cd fjell-node-lab
node scripts/run.mjs --describe lib-fs
npm ci
npm test
node scripts/run.mjs --json lib-fs
~~~

Look for this observation in the JSON result.

> The second create failed. Registration 0 still wears shirt 7.

The duplicate emits expected error diagnostics. One local filesystem does not establish behavior on a network mount.

## Run only this program

Start in a new empty directory outside the lab. Save the following as `package.json`. Keep the resulting lockfile for a repeatable run. It pins transitive versions that can change on a new resolution.

~~~json
{
  "name": "club-lib-fs",
  "private": true,
  "type": "module",
  "version": "0.0.0",
  "dependencies": {
    "@fjell/lib-fs": "5.0.1",
    "@fjell/types": "5.0.0"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "@types/node": "22.20.8"
  }
}
~~~

Save [lib-fs.mts](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/examples/lib-fs.mts) alongside the manifest. This listing matches its source at `a67a9797ed28`.

~~~ts
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createContainedFilesystemLibrary2 } from "@fjell/lib-fs";
import type { Item, ComKey } from "@fjell/types";

type Registration = Item<"registration", "season", "team"> & { shirt: number };
const key: ComKey<"registration", "season", "team"> = {
  kt: "registration",
  pk: 0,
  loc: [
    { kt: "season", lk: 2026 },
    { kt: "team", lk: "harbor" },
  ],
};
const root = await mkdtemp(join(tmpdir(), "cup-fjell-"));
try {
  const { operations } = createContainedFilesystemLibrary2<
    Registration,
    "registration",
    "season",
    "team"
  >("registration", ["season", "team"], ["registrations", "seasons", "teams"], {
    globalDirectory: root,
    autoCreateDirectories: true,
  });
  await operations.create({ shirt: 7 }, { key });
  await assert.rejects(
    operations.create({ shirt: 99 }, { key }),
    (e: unknown) =>
      e instanceof Error &&
      e.cause instanceof Error &&
      "code" in e.cause &&
      e.cause.code === "EEXIST",
  );
  const result = await operations.get(key);
  assert.equal(result?.shirt, 7);
  assert.deepEqual(result?.key, key);
  console.log("The second create failed. Registration 0 still wears shirt 7.");
} finally {
  await rm(root, { recursive: true });
}
~~~

The two compiler invocations check Bundler resolution and produce a NodeNext build. Check the audit output, including any advisories below the failure threshold.

~~~sh
npm install --package-lock-only
npm ci
npm ls --all
npm audit --audit-level=high
node node_modules/typescript/bin/tsc lib-fs.mts --strict --noUncheckedIndexedAccess --verbatimModuleSyntax --noEmitOnError --target ES2022 --types node --outDir build --noEmit --module ESNext --moduleResolution Bundler
node node_modules/typescript/bin/tsc lib-fs.mts --strict --noUncheckedIndexedAccess --verbatimModuleSyntax --noEmitOnError --target ES2022 --types node --outDir build --module NodeNext
node build/lib-fs.mjs
~~~

Both variants used synthetic data. The stand-alone program prints the observation above. [Try a related failure case](playbooks.md) or [review the integration](integration.md).

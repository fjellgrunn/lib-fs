# @fjell/lib-fs

Maps primary and contained records to files under an application directory. Reads and writes use the complete Item key so entries under different parents can share a local ID.

[npm 5.0.2](https://www.npmjs.com/package/@fjell/lib-fs/v/5.0.2) · [Release source](https://github.com/fjellgrunn/lib-fs/tree/8eaae55205ac92460edda5eefa781237f39f5477) · [Manifest](https://github.com/fjellgrunn/lib-fs/blob/8eaae55205ac92460edda5eefa781237f39f5477/package.json)

## Write and read a record in a temporary directory

The composite key contains the entry number, statement and account. This example creates a new directory for one run and removes it afterwards. The adapter logs its setup before printing the amount.

Save [lib-fs.mjs](https://github.com/fjellgrunn/lib-fs/blob/working/docs/lib-fs.mjs) in an empty directory. Run the following with Node.js 22.14+ or 24 and npm.

```sh
npm install --save-exact @fjell/lib-fs@5.0.2
node lib-fs.mjs
```

```js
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
```

Expected output

```text
1250
```

## Store Items in files

Use a private base directory and a deterministic mapping from each typed key. Confirm that a file contains the expected Item before returning it. Review atomic replacement and locking with the target filesystem.

| API | Use |
| --- | --- |
| `createFilesystemLibrary` | Configure the directory and the mapping from keys to filenames. |
| `createPrimaryFilesystemLibrary` | Use the primary ID for a top-level record. |
| `createContainedFilesystemLibrary2` | Supply ordered parent kinds and directory names for contained records. |

Run concurrent-write and interruption checks on the target filesystem. Operations on multiple files need an application recovery plan.

## Application checks

Create two records with the same local ID under different parents. Reopen the directory, verify both, and try creating one again. Check that the original bytes survive a rejected duplicate.

## Documentation

[API reference](https://getfjell.com/lib-fs.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-lib-fs) · [Dependencies](https://getfjell.com/architecture.html?language=typescript#part-lib-fs) · [Tests](https://getfjell.com/lib-fs.html?language=typescript#reference-check)

[Integration and tests](https://github.com/fjellgrunn/lib-fs/blob/working/docs/README.md) · [More examples](https://getfjell.com/example-node.html#sample-lib-fs) · [Agent guide](https://getfjell.com/agents.html#guide-lib-fs)

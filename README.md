[![Fjell File System · TypeScript. Store Items in files.](https://raw.githubusercontent.com/fjellgrunn/.github/852d51c72c2be6148576036a765d66b113c54f45/art/lib-fs.jpg)](https://getfjell.com/lib-fs.html?language=typescript)

[Field guide](https://getfjell.com/lib-fs.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-lib-fs) · [Connections](https://getfjell.com/architecture.html?language=typescript#part-lib-fs) · [For agents](https://getfjell.com/agents.html)

# @fjell/lib-fs

**Release 5.1.0** · [Store Decisions in local files](DECISIONS.md) with `@fjell/lib-fs/decisions`.

> Persist Items as files. Create entry `0` twice under one parent, then under another. Only the second write under the first parent should fail.

## Will a repeated create overwrite shirt 7?

**[@fjell/lib-fs@5.1.0](https://github.com/fjellgrunn/lib-fs/releases/tag/v5.1.0) · Node.js 22 + 24**

The second create failed. Registration 0 still wears shirt 7.

[Run the example](guide/usage.md) · [View source](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/examples/lib-fs.mts) · [Agent playbook](guide/playbooks.md) · [When to use it](guide/index.md)

The duplicate emits expected error diagnostics. One local filesystem does not establish behavior on a network mount.

Filesystem persistence library for Fjell framework.

## Status

🚧 **Development / Alpha** - This library is under active development.

## Overview

Store Fjell Items as JSON files in the local filesystem with support for the Fjell Operations CRUD interface. Perfect for local development, testing, and desktop applications.

## Features

- ✅ Primary and Contained items CRUD (`get`, `create`, `update`, `upsert`, `remove`, `all`, `one`)
- ✅ Type-safe with TypeScript
- ✅ Hierarchical storage on filesystem
- ✅ Direct filesystem access (Node.js built-ins)

### Not yet implemented

These are planned (see [CHANGELOG.md](./CHANGELOG.md) Next Steps and open issues) but **not** shipped yet:

- ❌ File attachments API (parity with `@fjell/lib-gcs`)
- ❌ Custom finders, actions, and facets

## Installation

```bash
npm install @fjell/lib-fs
```

## Quick Start

```typescript
import { createPrimaryFilesystemLibrary } from '@fjell/lib-fs';

interface User {
  kt: 'user';
  pk: string;
  name: string;
  email: string;
}

const userLib = createPrimaryFilesystemLibrary<User, 'user'>(
  'user',
  'users',
  './data'
);

// Create a user
const user = await userLib.operations.create({
  name: 'Alice',
  email: 'alice@example.com'
});

// File stored at: ./data/users/{uuid}.json
```

## Create and upsert migration (Fjell 5)

`create` is create-only: an existing identity is not overwritten. A duplicate
fails instead of silently replacing the existing file, including when two
creates race. Applications that previously used `create` to replace or merge
an existing item should use `update` for an existing key, or `upsert` when the
item may be absent. `upsert` reads before writing; it is not an atomic
compare-and-swap operation, and concurrent callers must handle conflicts.
Malformed or unreadable existing records are not treated as missing by upsert;
repair those records rather than expecting upsert to overwrite them.

## Use Cases

- ✅ Local development and testing
- ✅ Desktop applications
- ✅ Build-time data storage
- ✅ Configuration management
- ✅ Prototyping
- ✅ Development alternative to lib-gcs (CRUD only today)

## Documentation

Coming soon!

## License

Apache-2.0

## Author

Fjell Team

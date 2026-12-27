# Store decisions in local files

`@fjell/lib-fs/decisions` implements the storage contract from `@fjell/decisions/store`. Publish complete decision revisions using synced files and read historical editions. The ordinary Item API is unchanged.

Install Decisions 0.2.0 and this component together with Node.js 22.14+ or 24.

~~~sh
npm install --save-exact https://github.com/fjellgrunn/studio/releases/download/v0.2.0/fjell-decisions-0.2.0.tgz @fjell/lib-fs@5.1.0
~~~

Supply `directory`, an existing, private directory on a local POSIX filesystem. The host must supply an authenticated `access` object with a scope, actor and authorization function. The calling application supplies the initial offers, goals and coverage in `seed`.

```js
import { StoredDecisions } from "@fjell/decisions/store";
import { FilesystemDecisionStore } from "@fjell/lib-fs/decisions";

const store = new FilesystemDecisionStore(directory);
const host = new StoredDecisions(store, access);
await host.initialize(seed); // Only for a new scope
const decision = await host.current(0);
console.log(decision.ref.key, decision.answer);
```

To resume, construct the host again with the same scope and omit initialization. Pass `host.reader()` to observers. Keep the raw store and the host in trusted code.

## Persistence

A committed revision is a complete JSON file. The adapter syncs a private temporary file, publishes it by creating a hard link at the next revision number and syncs the directory. Only one writer can create that name. An abandoned temporary file remains invisible after a crash.

Use a filesystem that implements local hard links and directory sync. Keep the directory private. Keep every numbered file in place. Each successful write adds a complete image, so disk consumption grows faster than the live state. Provision space for history and test recovery on the target volume before adopting this format. The per-image limit is 8 MiB.

Read a committed revision without changing it.

```js
import { inspectArchive } from "@fjell/decisions/store";
const original = await inspectArchive(access, scope => store.revision(scope, 1));
console.log(original.state.asOf, original.state.cursor);
```

All changes to the protected facts, holds, permissions and bookings must go through the same authority. If records in another system change independently, its writes are outside this guarantee. Retry an uncertain approval with its original decision reference and request ID. External provisioning needs a separate protocol.

## Verify from source

Run `npm run build`, then `npm run test:decisions`. The fixture creates its own temporary files. The test races three writers, checks the stored result after reopening and rejects stale or oversized replacements.

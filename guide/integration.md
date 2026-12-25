# Connecting @fjell/lib-fs

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

## Where it fits

Store small, inspectable Item files in an application-owned directory with create-only handling. Test locking and rename semantics on the target filesystem. TypeScript and native layouts differ. Import old trees explicitly.

The [example](usage.md) makes one point observable. A temporary directory holds registration zero under Harbor’s 2026 season. The second create has a different shirt. The native EEXIST cause is checked and the original key and shirt are read back. The duplicate emits expected error diagnostics. One local filesystem does not establish behavior on a network mount.

## Two connections to consider

| Neighbor | How the application uses it |
| --- | --- |
| [@fjell/lib](https://getfjell.com/lib.html?language=typescript) | Apply application rules before the write. Give a rejected create a distinct outcome. |
| [@fjell/lib-gcs](https://getfjell.com/lib-gcs.html?language=typescript) | Moving to objects needs a separate path and generation test. A local filename alone cannot establish the remote key. |

These are design choices. The actual direct Fjell relationships in the [release manifest](https://github.com/fjellgrunn/lib-fs/blob/0a0c2c0aad95726b12854fa537a1c7c0599caab7/package.json) are listed below.

[@fjell/core](https://getfjell.com/core.html?language=typescript), [@fjell/lib](https://getfjell.com/lib.html?language=typescript), [@fjell/logging](https://getfjell.com/logging.html?language=typescript), [@fjell/registry](https://getfjell.com/registry.html?language=typescript), [@fjell/types](https://getfjell.com/types.html?language=typescript).

## Try the boundary in your application

Create a temporary tree. Repeat a create, then reopen and verify the first body. Check IDs under two different parents.

Check an outcome and its side effects separately. Keep the authorization decision with the application. [Read the related chapters](https://getfjell.com/books.html#route-create) or [run the focused checks](playbooks.md).

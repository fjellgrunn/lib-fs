# @fjell/lib-fs in a team roster

[@fjell/lib-fs@5.0.1](https://www.npmjs.com/package/@fjell/lib-fs/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/lib-fs/tree/0a0c2c0aad95726b12854fa537a1c7c0599caab7) · [field guide](https://getfjell.com/lib-fs.html?language=typescript)

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

## Will a repeated create overwrite shirt 7?

A temporary directory holds registration zero under Harbor’s 2026 season. The second create has a different shirt. The native EEXIST cause is checked and the original key and shirt are read back.

| Decision | Criterion |
| --- | --- |
| Choose this library | Store small, inspectable Item files in an application-owned directory with create-only handling. |
| Keep it simpler | Use your database for multiple cooperating writers when local filesystem semantics cannot guarantee what the application needs. |
| Responsibility of the caller | Test locking and rename semantics on the target filesystem. TypeScript and native layouts differ. Import old trees explicitly. |

## Choose a starting point

- [Run one program](usage.md) from a clean consumer. Expected result — The second create failed. Registration 0 still wears shirt 7.
- [Trace the interfaces](integration.md) to see what belongs in the surrounding application.
- [Check the source and plan a failure case](playbooks.md) against the verified release.
- [Read the field books](https://getfjell.com/books.html#route-create) · Is it safe to repeat a create?

[Decision data](https://getfjell.com/agents/lib-fs.json) · [All sixteen exercises](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/recipes.json)

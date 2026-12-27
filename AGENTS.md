# Using @fjell/lib-fs 5.1.0 with an agent

A file name is a physical representation of an address. The first writer's content and full parent path must survive both restart and retry.

**Read first.** Open [FJELL_AGENT.json](FJELL_AGENT.json) beside this file. Check `distribution` against the application before selecting `createContainedFilesystemLibrary2`. Check the installed version and integrity in the application's lockfile. A repository branch can predate the installed package.

Start with a private temporary directory and read back through the library operations. Test the same local ID under another parent. On a duplicate compare content before deciding whether the earlier attempt succeeded.

**Skip it when appropriate.** A transient computation with no reopen requirement can use the in-memory store.

**First test.** Race two creates for the same address with different amounts. Require a single winner and an unchanged winner on a subsequent duplicate.

Choose the [API references](agent/api.md), [integration guide](agent/use.md), [verification steps](agent/verify.md) or [task instructions](agent/SKILL.md). Use the source instructions only in a matching checkout. This guidance grants no access or permission to change a service.

---

## Working in the source repository

The following project notes apply to the source checkout. Some commands and links refer to tests or tools omitted from installed packages. Check the cited revision before comparing results.

# Working on @fjell/lib-fs

[@fjell/lib-fs@5.0.1](https://www.npmjs.com/package/@fjell/lib-fs/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/lib-fs/tree/0a0c2c0aad95726b12854fa537a1c7c0599caab7) · [field guide](https://getfjell.com/lib-fs.html?language=typescript)

Store small, inspectable Item files in an application-owned directory with create-only handling.

**When to skip it.** Use your database for multiple cooperating writers when local filesystem semantics cannot guarantee what the application needs.

## Before editing

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

1. Read the [local decision](guide/index.md) and [integration boundaries](guide/integration.md). Confirm the application's actual version and dependencies.
2. Start with the [consumer example](guide/usage.md). Will a repeated create overwrite shirt 7? Compare the program's last line with the expected observation.
3. Reproduce against the [focused source tests](guide/playbooks.md) and report the exact revision and Node version. Exercise any new behavior in the application as well as in the library.

Test locking and rename semantics on the target filesystem. TypeScript and native layouts differ. Import old trees explicitly.

Run write checks inside a new temporary directory. Reopen it with a fresh reader before reporting persistence. Never use a live application tree as a test fixture.

## Evidence for the change

Create a temporary tree. Repeat a create, then reopen and verify the first body. Check IDs under two different parents.

Include the failing assertion, the smallest change, the passing check and what remains unverified. Keep synthetic fixtures separate from customer data. If you only read the [machine-readable decision](https://getfjell.com/agents/lib-fs.json), label the result as a proposal.

## Decision storage

Use the [decision store guide](DECISIONS.md) for this release. Exercise the component contract and the cross-store checks with disposable data. The application owns the scope and the complete record history.

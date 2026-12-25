# @fjell/lib-fs playbook

[@fjell/lib-fs@5.0.1](https://www.npmjs.com/package/@fjell/lib-fs/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/lib-fs/tree/0a0c2c0aad95726b12854fa537a1c7c0599caab7) · [field guide](https://getfjell.com/lib-fs.html?language=typescript)

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

## 1. Decide before adding a dependency

Store small, inspectable Item files in an application-owned directory with create-only handling. Use your database for multiple cooperating writers when local filesystem semantics cannot guarantee what the application needs.

Read the [decision record](https://getfjell.com/agents/lib-fs.json) or run `node src/cli.mjs explain lib-fs typescript` in [Navigator v0.2.0](https://github.com/fjellgrunn/navigator/tree/v0.2.0). The decision includes a proposed test. An adviser cannot certify the environment where your application will run.

## 2. Reproduce one behavior

Follow [the consumer run](usage.md). Match the package version, source SHA-256 and observation from `node scripts/run.mjs --json lib-fs` with the [pinned recipe](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/recipes.json). If the dependency tree differs, record it before changing any code.

The duplicate emits expected error diagnostics. One local filesystem does not establish behavior on a network mount.

## 3. Check the source

Use Node.js 22.14+ or 24 in a fresh folder. The checked source revision is `0a0c2c0aad95726b12854fa537a1c7c0599caab7`.

~~~sh
git clone --depth 1 --branch v5.0.1 https://github.com/fjellgrunn/lib-fs.git inspect-lib-fs
cd inspect-lib-fs
test "$(git rev-parse HEAD)" = "0a0c2c0aad95726b12854fa537a1c7c0599caab7" || exit 1
npm ci
node node_modules/vitest/vitest.mjs run tests/operations/numeric-identity.test.ts tests/operations/contained-create.test.ts tests/integration/create-hook-boundary.test.ts
~~~

This focused run passed **21 tests** on each of Node.js 22.24 and 24.24. The consumer above runs against npm. The tests here exercise a source checkout.

- [tests/operations/numeric-identity.test.ts](https://github.com/fjellgrunn/lib-fs/blob/0a0c2c0aad95726b12854fa537a1c7c0599caab7/tests/operations/numeric-identity.test.ts)
- [tests/operations/contained-create.test.ts](https://github.com/fjellgrunn/lib-fs/blob/0a0c2c0aad95726b12854fa537a1c7c0599caab7/tests/operations/contained-create.test.ts)
- [tests/integration/create-hook-boundary.test.ts](https://github.com/fjellgrunn/lib-fs/blob/0a0c2c0aad95726b12854fa537a1c7c0599caab7/tests/integration/create-hook-boundary.test.ts)

## 4. Extend the exercise

Race two writers in separate processes on a disposable directory on the target filesystem. Read both the winner and the corresponding key under a sibling team. Simulate interruption before retrying.

This is a proposed application check. Record the setup, inputs, observations and any remaining differences. State whether the backing service was real, emulated or absent.

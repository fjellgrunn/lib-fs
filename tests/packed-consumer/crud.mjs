import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPrimaryFilesystemLibrary } from '@fjell/lib-fs';

const directory = await mkdtemp(join(tmpdir(), 'fjell-fs-crud-'));
try {
  const library = createPrimaryFilesystemLibrary('user', 'users', directory);
  const created = await library.operations.create({ name: 'Alice', email: 'alice@example.com' });
  const key = { kt: 'user', pk: created.pk };
  assert.equal((await library.operations.get(key)).name, 'Alice');
  assert.equal((await library.operations.update(key, { name: 'Alicia' })).name, 'Alicia');
  assert.equal((await library.operations.get(key)).email, 'alice@example.com');
  assert.equal((await library.operations.all()).items.length, 1);
  assert.ok((await readdir(join(directory, 'users'))).length > 0);
  await library.operations.remove(key);
  assert.equal(await library.operations.get(key), null);
  console.log('PACKED_FS_CRUD_COMPLETE');
} finally {
  await rm(directory, { recursive: true, force: true });
}

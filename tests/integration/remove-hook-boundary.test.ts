import { describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createPrimaryFilesystemLibrary } from '../../src/primary/FilesystemLibrary';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('public remove hook boundary', () => {
  it.each(['primary', 'contained'] as const)('%s forwards the key to a successful preRemove', async (kind) => {
    const dir = await mkdtemp(join(tmpdir(), 'fs-remove-hook-'));
    try {
      const hook = vi.fn(async () => { await stat(dir); return {}; });
      const options = { hooks: { preRemove: hook } } as any;
      const library = kind === 'primary'
        ? createPrimaryFilesystemLibrary('person', 'people', dir, options)
        : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], dir, options);
      const key = kind === 'primary' ? { kt: 'person', pk: 0 }
        : { kt: 'person', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
      await (library.operations.create as any)({ key, name: 'remove me' });
      await (library.operations.remove as any)(key);
      expect(hook).toHaveBeenCalledOnce();
      expect(hook).toHaveBeenCalledWith(key);
      expect(await library.operations.get(key as any)).toBeNull();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  it.each(['primary', 'contained'] as const)('%s rejects a key corrupted by preRemove without deleting files', async (kind) => {
    const dir = await mkdtemp(join(tmpdir(), 'fs-remove-mutated-'));
    try {
      const hook = vi.fn(async (key: any) => { key.kt = 'wrong'; return {}; });
      const options = { hooks: { preRemove: hook } } as any;
      const library = kind === 'primary'
        ? createPrimaryFilesystemLibrary('person', 'people', dir, options)
        : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], dir, options);
      const key = kind === 'primary' ? { kt: 'person', pk: 0 }
        : { kt: 'person', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
      await (library.operations.create as any)({ key, name: 'preserved' });
      await expect((library.operations.remove as any)({ ...key })).rejects.toThrow();
      expect(hook).toHaveBeenCalledOnce();
      expect((await library.operations.get(key as any) as any)?.name).toBe('preserved');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  it.each(['primary', 'contained'] as const)('%s rejects malformed keys before preRemove', async (kind) => {
    const hook = vi.fn(async () => { await stat(process.cwd()); throw new Error('hook reached'); });
    const options = { hooks: { preRemove: hook } } as any;
    const library = kind === 'primary'
      ? createPrimaryFilesystemLibrary('person', 'people', '/unused', options)
      : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], '/unused', options);
    const remove = library.operations.remove as any;
    const malformed = kind === 'primary'
      ? [null, {}, { kt: 'wrong', pk: 'x' }, { kt: 'person', pk: '' }]
      : [null, {}, { kt: 'person', pk: 'x', loc: [{ kt: 'wrong', lk: 'x' }] },
          { kt: 'person', pk: 'x', loc: [{ kt: 'parent', lk: null }] }];
    for (const key of malformed) {
      await expect(remove(key)).rejects.toThrow();
      expect(hook).not.toHaveBeenCalled();
    }
    const valid = kind === 'primary' ? { kt: 'person', pk: 0 }
      : { kt: 'person', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
    await expect(remove(valid)).rejects.toThrow();
    expect(hook).toHaveBeenCalledOnce();
  });
});

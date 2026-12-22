import { describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createPrimaryFilesystemLibrary } from '../../src/primary/FilesystemLibrary';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('public create hook boundary', () => {
  it('creates a contained numeric identity and revalidates a hook mutation', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fs-contained-hook-'));
    try {
      let corrupt = false;
      const hook = vi.fn(async (item: any) => corrupt ? { ...item, kt: 'wrong' } : item);
      const library = createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], dir,
        { hooks: { preCreate: hook } } as any);
      const key = { kt: 'person', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
      const create = library.operations.create as any;
      expect((await create({ key, name: 'valid' })).key).toEqual(key);
      expect((await library.operations.get(key as any) as any)?.name).toBe('valid');
      corrupt = true;
      await expect(create({ key: { ...key, pk: 1 } })).rejects.toThrow();
      expect(hook).toHaveBeenCalledTimes(2);
      expect(await library.operations.get({ ...key, pk: 1 } as any)).toBeNull();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  it.each(['primary', 'contained'] as const)('%s validates supplied key before preCreate', async (kind) => {
    const stop = new Error('hook reached');
    const hook = vi.fn(async () => { await stat(process.cwd()); throw stop; });
    const options = { hooks: { preCreate: hook } } as any;
    const library = kind === 'primary'
      ? createPrimaryFilesystemLibrary('person', 'people', '/unused', options)
      : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], '/unused', options);
    const create = library.operations.create as any;
    for (const key of [null, {}, { kt: 'person' }, { kt: 'person', pk: '' }, { kt: 'person', pk: NaN }]) {
      await expect(create({ key })).rejects.toThrow();
      expect(hook).not.toHaveBeenCalled();
    }
    const key = kind === 'primary' ? { kt: 'person', pk: 0 } :
        { kt: 'person', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
    await expect(create({ key })).rejects.toThrow();
    expect(hook).toHaveBeenCalledOnce();
    if (kind === 'primary') {
      await expect(create({ name: 'generated key' })).rejects.toThrow();
      expect(hook).toHaveBeenCalledTimes(2);
    }
  });
  it('rejects a key corrupted by preCreate before filesystem writes', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fs-hook-mutated-'));
    try {
      const hook = vi.fn(async (item: any) => ({ ...item, key: { kt: 'person', pk: '' } }));
      const library = createPrimaryFilesystemLibrary('person', 'people', dir, { hooks: { preCreate: hook } } as any);
      await expect((library.operations.create as any)({ key: { kt: 'person', pk: 'a' } })).rejects.toThrow();
      expect(hook).toHaveBeenCalledOnce();
      await expect(stat(join(dir, 'people'))).rejects.toMatchObject({ code: 'ENOENT' });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  it('rejects flat and conflicting identities before a real hook and allows real creates', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fs-hook-'));
    try {
      const hook = vi.fn(async (item: any) => { await stat(dir); return item; });
      const library = createPrimaryFilesystemLibrary('person', 'people', dir, { hooks: { preCreate: hook } } as any);
      const create = library.operations.create as any;
      const key = { kt: 'person', pk: 'a' };
      for (const [item, options] of [
        [{ pk: null }, undefined], [{ pk: '' }, undefined], [{ pk: Infinity }, undefined],
        [{ kt: 'wrong' }, undefined], [{ loc: [{ kt: 'parent', lk: 1 }] }, undefined],
        [{ key, pk: 'other' }, undefined], [{ key }, { key: { kt: 'person', pk: 'other' } }],
        [{ key }, { locations: [{ kt: 'parent', lk: 1 }] }]
      ]) {
        await expect(create(item, options)).rejects.toThrow();
        expect(hook).not.toHaveBeenCalled();
      }
      const result = await create({ key, name: 'valid' });
      expect(result.key).toEqual(key);
      expect(hook).toHaveBeenCalledTimes(1);
      expect((await library.operations.get(key as any) as any)?.name).toBe('valid');
      const generated = await create({ name: 'generated' });
      expect(generated.key.pk).toBeTruthy();
      expect(hook).toHaveBeenCalledTimes(2);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

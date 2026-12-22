import { describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createPrimaryFilesystemLibrary } from '../../src/primary/FilesystemLibrary';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('public update hook boundary', () => {
  it.each(['primary', 'contained'] as const)('%s validates before and after preUpdate', async (kind) => {
    const dir = await mkdtemp(join(tmpdir(), 'fs-update-hook-'));
    try {
      let corrupt = false;
      const hook = vi.fn(async (_key: any, item: any) => {
        await stat(dir);
        return corrupt ? { ...item, key: { kt: 'wrong', pk: 0 } } : item;
      });
      const options = { hooks: { preUpdate: hook } } as any;
      const lib = kind === 'primary'
        ? createPrimaryFilesystemLibrary('person', 'people', dir, options)
        : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], dir, options);
      const key = kind === 'primary' ? { kt: 'person', pk: 0 } :
          { kt: 'person', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
      const update = lib.operations.update as any;
      await (lib.operations.create as any)({ key, name: 'original' });
      for (const [badKey, item] of [
        [{ ...key, kt: 'wrong' }, { name: 'bad' }],
        [{ ...key, pk: null }, { name: 'bad' }],
        [key, { key: { kt: 'wrong', pk: 0 } }],
        [key, { key: { ...key, pk: 1 } }],
        [key, { loc: [{ kt: 'wrong', lk: 0 }] }]
      ]) {
        await expect(update(badKey, item)).rejects.toThrow();
        expect(hook).not.toHaveBeenCalled();
      }
      const result = await update(key, { name: 'updated', kt: 'legacy', pk: 'legacy' });
      expect(result.key).toEqual(key);
      expect(result.name).toBe('updated');
      expect(hook).toHaveBeenCalledOnce();
      corrupt = true;
      await expect(update(key, { name: 'corrupt' })).rejects.toThrow();
      expect(hook).toHaveBeenCalledTimes(2);
      expect((await lib.operations.get(key as any) as any).name).toBe('updated');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

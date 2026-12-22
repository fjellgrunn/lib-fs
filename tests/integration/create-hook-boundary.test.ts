import { describe, expect, it, vi } from 'vitest';
import { stat } from 'node:fs/promises';
import { createPrimaryFilesystemLibrary } from '../../src/primary/FilesystemLibrary';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('public create hook boundary', () => {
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
});

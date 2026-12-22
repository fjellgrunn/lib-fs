import { describe, expect, it, vi } from 'vitest';
import { stat } from 'node:fs/promises';
import { createPrimaryFilesystemLibrary } from '../../src/primary/FilesystemLibrary';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('public remove hook boundary', () => {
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

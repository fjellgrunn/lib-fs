import { describe, expect, it, vi } from 'vitest';

import { createPrimaryFilesystemLibrary } from '../../src/primary/FilesystemLibrary';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('batched public identity boundaries', () => {
  it.each(['primary', 'contained'] as const)('%s rejects malformed identities at public entrypoints', async (kind) => {
    const hook = vi.fn(async () => { throw new Error('hook reached'); });
    const options = { hooks: { preUpdate: hook } } as any;
    const lib = kind === 'primary'
      ? createPrimaryFilesystemLibrary('person', 'people', '/unused', options)
      : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], '/unused', options);
    const operations = lib.operations as any;
    const badKey = { kt: 'wrong', pk: 0 };
    const badLocations = [{ kt: 'wrong', lk: 0 }];
    for (const [name, args] of [
      ['get', [badKey]],
      ['update', [badKey, { name: 'invalid' }]],
      ['upsert', [badKey, { name: 'invalid' }]],
      ['all', [{}, badLocations]],
      ['one', [{}, badLocations]]
    ] as [string, any[]][]) {
      await expect(operations[name](...args)).rejects.toThrow();
      expect(hook).not.toHaveBeenCalled();
    }
  });

  it.each(['primary', 'contained'] as const)('%s rejects conflicting upsert identities', async (kind) => {
    const lib = kind === 'primary'
      ? createPrimaryFilesystemLibrary('person', 'people', '/unused')
      : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], '/unused');
    const loc = kind === 'contained' ? [{ kt: 'parent', lk: 0 }] : [];
    const key = kind === 'contained' ? { kt: 'person', pk: 0, loc } : { kt: 'person', pk: 0 };
    const upsert = lib.operations.upsert as any;
    for (const item of [{ key: { ...key, pk: 1 } }]) {
      await expect(upsert(key, item, loc)).rejects.toThrow();
    }
    if (kind === 'contained') {
      await expect(upsert(key, {}, [{ kt: 'parent', lk: 1 }])).rejects.toThrow();
    }
  });
});

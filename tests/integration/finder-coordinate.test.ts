import { describe, expect, it, vi } from 'vitest';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('contained finder coordinates', () => {
  it.each(['find', 'findOne'] as const)('%s rejects malformed locations before finder', async (method) => {
    const finder = vi.fn(async () => []);
    const library = createContainedFilesystemLibrary(
      ['child', 'parent'], ['children', 'parents'], '/unused-finder-test',
      { finders: { probe: finder } } as any
    );
    const invalid = [undefined, [], [{ kt: 'wrong', lk: 'p' }],
      [{ kt: 'parent', lk: '' }], [{ kt: 'parent', lk: NaN }],
      [{ kt: 'parent', lk: {} }], [{ kt: 'parent', lk: 'p' }, { kt: 'parent', lk: 'q' }]];
    for (const locations of invalid) {
      await expect((library.operations[method] as any)('probe', {}, locations)).rejects.toThrow();
      expect(finder).not.toHaveBeenCalled();
    }
    await (library.operations[method] as any)('probe', {}, [{ kt: 'parent', lk: 0 }]);
    expect(finder).toHaveBeenCalledOnce();
  });
});

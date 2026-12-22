import { describe, expect, it, vi } from 'vitest';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('contained finder coordinates', () => {
  it.each(['find', 'findOne'] as const)('%s rejects malformed locations before finder', async (method) => {
    const finder = vi.fn(async (...args: any[]) => { void args; return []; });
    const library = createContainedFilesystemLibrary(
      ['child', 'parent'], ['children', 'parents'], '/unused-finder-test',
      { finders: { probe: finder } } as any
    );
    const invalid = [null, [], [{ kt: 'wrong', lk: 'p' }],
      [{ kt: 'parent', lk: '' }], [{ kt: 'parent', lk: NaN }],
      [{ kt: 'parent', lk: {} }], [{ kt: 'parent', lk: 'p' }, { kt: 'parent', lk: 'q' }]];
    for (const locations of invalid) {
      await expect((library.operations[method] as any)('probe', {}, locations)).rejects.toThrow();
      expect(finder).not.toHaveBeenCalled();
    }
    await (library.operations[method] as any)('probe', {}, [{ kt: 'parent', lk: 0 }]);
    expect(finder).toHaveBeenCalledOnce();
    await (library.operations[method] as any)('probe', {});
    expect(finder).toHaveBeenCalledTimes(2);
    expect(finder.mock.calls[1][1]).toEqual([]);
    expect(finder.mock.calls[1][2]).toEqual(method === 'findOne' ? { limit: 1 } : undefined);
    const params = { marker: 'value' };
    const locations = [{ kt: 'parent', lk: 0 }];
    const options = { limit: 4 };
    await (library.operations[method] as any)('probe', params, locations, options);
    expect(finder.mock.calls[2]).toEqual([params, locations, method === 'findOne' ? { limit: 1 } : options]);
  });
});

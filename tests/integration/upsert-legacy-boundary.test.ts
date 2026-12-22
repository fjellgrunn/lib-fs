import { describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createPrimaryFilesystemLibrary } from '../../src/primary/FilesystemLibrary';
import { createContainedFilesystemLibrary } from '../../src/contained/FilesystemLibrary';

describe('upsert legacy identity', () => {
  it.each(['primary', 'contained'] as const)('%s preserves path identity on update but validates creation', async (kind) => {
    const dir = await mkdtemp(join(tmpdir(), 'fs-upsert-legacy-'));
    try {
      const lib = kind === 'primary'
        ? createPrimaryFilesystemLibrary('person', 'people', dir)
        : createContainedFilesystemLibrary(['person', 'parent'], ['people', 'parents'], dir);
      const loc = kind === 'contained' ? [{ kt: 'parent', lk: 0 }] : undefined;
      const key = kind === 'primary' ? { kt: 'person', pk: 0 } : { kt: 'person', pk: 0, loc };
      const operations = lib.operations as any;
      await operations.create({ key, name: 'original' });
      const result = await operations.upsert(key, { kt: 'legacy', pk: 'legacy', name: 'updated' }, loc);
      expect(result.key).toEqual(key);
      expect(result.name).toBe('updated');
      expect((await operations.get(key)).name).toBe('updated');
      const file = kind === 'primary' ? join(dir, 'people', '0.json') : join(dir, 'parents', '0', 'people', '0.json');
      const legacy = JSON.parse(await readFile(file, 'utf8'));
      delete legacy.key;
      await writeFile(file, JSON.stringify(legacy));
      const recovered = await operations.upsert(key, { kt: 'wrong', pk: 'wrong', name: 'recovered' }, loc);
      expect(recovered.key).toEqual(key);
      expect((await operations.get(key)).name).toBe('recovered');
      const created = await operations.upsert({ ...key, pk: 1 }, { kt: 'wrong', pk: 2, name: 'created' }, loc);
      expect(created.key).toEqual({ ...key, pk: 1 });
      expect((await operations.get({ ...key, pk: 1 })).name).toBe('created');
      await expect(operations.upsert(key, { key: { ...key, pk: 2 } }, loc)).rejects.toThrow();
      expect((await operations.get(key)).name).toBe('recovered');
      const conflicting = JSON.parse(await readFile(file, 'utf8'));
      conflicting.key.pk = 999;
      const bytes = JSON.stringify(conflicting);
      await writeFile(file, bytes);
      await expect(operations.upsert(key, { name: 'must not overwrite' }, loc)).rejects.toThrow();
      expect(await readFile(file, 'utf8')).toBe(bytes);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

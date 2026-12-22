import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { all } from '../../src/ops/all';
import { PathBuilder } from '../../src/PathBuilder';
import { FileProcessor } from '../../src/FileProcessor';
import { DirectoryManager } from '../../src/DirectoryManager';

describe('listing configured storage paths', () => {
  let root: string;
  beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), 'fs-list-extension-')); });
  afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

  it.each([true, false])('lists primary items with extension=%s without modifying files', async (extension) => {
    const builder = new PathBuilder({ globalDirectory: root, directoryPaths: ['items'], kta: ['item'], useJsonExtension: extension });
    const file = builder.buildPath({ kt: 'item', pk: 'item-1' });
    const bytes = JSON.stringify({ kt: 'item', pk: 'item-1', name: 'legacy' }, null, 2);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, bytes);
    const result = await all(undefined, undefined, builder, new FileProcessor(), new DirectoryManager(root), { kt: 'item', kta: ['item'] } as any);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ pk: 'item-1', key: { kt: 'item', pk: 'item-1' } });
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });

  it('lists extensionless contained items using the parent location', async () => {
    const builder = new PathBuilder({ globalDirectory: root, directoryPaths: ['children', 'parents'], kta: ['child', 'parent'], useJsonExtension: false });
    const loc = [{ kt: 'parent', lk: 'parent-1' }];
    const file = builder.buildPath({ kt: 'child', pk: 'child-1', loc } as any);
    const bytes = JSON.stringify({ kt: 'child', pk: 'child-1', loc, name: 'legacy' });
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, bytes);
    const result = await all(undefined, loc as any, builder, new FileProcessor(), new DirectoryManager(root), { kt: 'child', kta: ['child', 'parent'] } as any);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ pk: 'child-1', key: { kt: 'child', pk: 'child-1', loc } });
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });
});

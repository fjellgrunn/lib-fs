import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { PathBuilder } from '../../src/PathBuilder';
import { FileProcessor } from '../../src/FileProcessor';
import { DirectoryManager } from '../../src/DirectoryManager';
import { get } from '../../src/ops/get';
import { update } from '../../src/ops/update';
import { create } from '../../src/ops/create';

describe('numeric persisted identity', () => {
  let dir: string;
  let builder: PathBuilder;
  let processor: FileProcessor;
  let directories: DirectoryManager;
  const coordinate = { kt: 'child', kta: ['child', 'parent'] } as any;
  let options: any;
  const stored = { kt: 'child', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
  const requested = { kt: 'child', pk: '0', loc: [{ kt: 'parent', lk: '0' }] };
  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'numeric-identity-'));
    builder = new PathBuilder({ globalDirectory: dir, directoryPaths: ['children', 'parents'], kta: ['child', 'parent'], useJsonExtension: true });
    processor = new FileProcessor();
    directories = new DirectoryManager(dir);
    options = { globalDirectory: dir, encoding: 'utf-8', autoCreateDirectories: true };
  });
  afterEach(async () => { await fs.rm(dir, { recursive: true, force: true }); });
  async function write(value: any) {
    const file = builder.buildPath(stored as any);
    await directories.ensureNestedDirectories(file);
    const bytes = JSON.stringify(value, null, 2);
    await fs.writeFile(file, bytes);
    return { file, bytes };
  }
  it('reads string path components without relabeling numeric stored identity', async () => {
    await write({ ...stored, key: stored, name: 'before' });
    const item = await get(requested as any, builder, processor, coordinate, options);
    expect(item).toMatchObject({ ...stored, key: stored, name: 'before' });
  });
  it.each(['deep', 'shallow', 'replace'] as const)('preserves numeric identity on %s update', async (mergeStrategy) => {
    const { file } = await write({ ...stored, key: stored, name: 'before' });
    const item = await update(requested as any, { name: 'after' } as any, { mergeStrategy } as any,
      builder, processor, directories, coordinate, options);
    expect(item).toMatchObject({ ...stored, key: stored, name: 'after' });
    expect(JSON.parse(await fs.readFile(file, 'utf8'))).toMatchObject({ ...stored, key: stored, name: 'after' });
  });
  it.each(['deep', 'shallow', 'replace'] as const)('accepts returned numeric nested identity on %s update', async (mergeStrategy) => {
    const { file } = await write({ ...stored, key: stored, name: 'before' });
    const item = await update(requested as any, { key: stored, loc: stored.loc, name: 'after' } as any,
      { mergeStrategy } as any, builder, processor, directories, coordinate, options);
    expect(item).toMatchObject({ ...stored, key: stored, name: 'after' });
    expect(JSON.parse(await fs.readFile(file, 'utf8'))).toMatchObject({ ...stored, key: stored, name: 'after' });
  });
  it('rejects nested string identity when stored identity is numeric', async () => {
    const { file, bytes } = await write({ ...stored, key: stored, name: 'before' });
    await expect(update(requested as any, { key: requested, name: 'after' } as any, undefined,
      builder, processor, directories, coordinate, options)).rejects.toThrow();
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });
  it('lists a numeric parent through its canonical string path without changing identity', async () => {
    const { file, bytes } = await write({ ...stored, key: stored, name: 'before' });
    const { all } = await import('../../src/ops/all');
    const result = await all({}, requested.loc as any, builder, processor, directories, coordinate);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ ...stored, key: stored, name: 'before' });
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });
  it('rejects contradictory nested identity without changing bytes', async () => {
    const { file, bytes } = await write({ ...stored, key: { ...stored, pk: '00' }, name: 'before' });
    await expect(update(requested as any, { name: 'after' } as any, undefined,
      builder, processor, directories, coordinate, options)).rejects.toThrow('identity conflicts');
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });
  it('does not interpret noncanonical alias 00 as numeric zero', async () => {
    const { file, bytes } = await write({ ...stored, key: stored, name: 'before' });
    const alias = { ...requested, pk: '00' };
    expect(await get(alias as any, builder, processor, coordinate, options)).toBeNull();
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });
  it('does not overwrite a numeric record when created through its string path', async () => {
    const { file, bytes } = await write({ ...stored, key: stored, name: 'before' });
    await expect(create({ name: 'new' } as any, { key: requested } as any,
      builder, processor, directories, coordinate, options)).rejects.toThrow();
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });
});

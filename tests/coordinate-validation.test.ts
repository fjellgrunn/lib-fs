import { afterEach, describe, expect, it } from 'vitest';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { createDefinition } from '../src/Definition';
import { createOperations } from '../src/Operations';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => fs.rm(root, { recursive: true, force: true })));
});

describe('public coordinate validation', () => {
  it('accepts a contained key with a numeric zero parent and primary key', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'fs-valid-'));
    roots.push(root);
    const ops: any = createOperations(createDefinition(['child', 'parent'] as any, [], ['children', 'parents'], root, {}));
    const key = { kt: 'child', pk: 0, loc: [{ kt: 'parent', lk: 0 }] };
    await ops.create({ name: 'x' }, { key });
    expect((await ops.get(key)).key).toEqual(key);
  });
  it.each([
    { kt: 'person' }, { kt: 'person', pk: null }, { kt: 'person', pk: {} },
    { kt: 'person', pk: false }, { kt: 'person', pk: NaN },
    { kt: 'person', pk: 'x', loc: [{ kt: 'other', lk: 'y' }] }
  ])('rejects malformed primary key %j without creating paths', async key => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'fs-key-'));
    roots.push(root);
    const ops: any = createOperations(createDefinition(['person'] as any, [], ['people'], root, {}));
    await expect(ops.get(key)).rejects.toThrow();
    await expect(ops.create({ name: 'x' }, { key })).rejects.toThrow();
    await expect(ops.update(key, { name: 'x' })).rejects.toThrow();
    await expect(ops.upsert(key, { name: 'x' })).rejects.toThrow();
    await expect(ops.remove(key)).rejects.toThrow();
    expect(await fs.readdir(root)).toEqual([]);
  });

  it.each([
    [[]], [[{ kt: 'wrong', lk: 'p' }]], [[{ kt: 'parent', lk: null }]],
    [[{ kt: 'parent', lk: {} }]], [[{ kt: 'parent', lk: 'p' }, { kt: 'parent', lk: 'q' }]]
  ])('rejects malformed contained locations %j without creating paths', async loc => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'fs-loc-'));
    roots.push(root);
    const ops: any = createOperations(createDefinition(['child', 'parent'] as any, [], ['children', 'parents'], root, {}));
    const key = { kt: 'child', pk: 'x', loc };
    await expect(ops.get(key)).rejects.toThrow();
    await expect(ops.create({ name: 'x' }, { key })).rejects.toThrow();
    await expect(ops.update(key, { name: 'x' })).rejects.toThrow();
    await expect(ops.upsert(key, { name: 'x' }, loc)).rejects.toThrow();
    await expect(ops.remove(key)).rejects.toThrow();
    await expect(ops.all({}, loc)).rejects.toThrow();
    expect(await fs.readdir(root)).toEqual([]);
  });
});

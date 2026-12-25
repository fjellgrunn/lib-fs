import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { create } from '../src/ops/create';
import { get } from '../src/ops/get';
import { update } from '../src/ops/update';
import { FileProcessor } from '../src/FileProcessor';
import { PathBuilder } from '../src/PathBuilder';
import { DirectoryManager } from '../src/DirectoryManager';

const capture = vi.hoisted(() => ({ calls: [] as unknown[][] }));
vi.mock('../src/logger.js', () => {
  const record = (...args: unknown[]) => capture.calls.push(args);
  return { default: { get: () => ({ default: record, debug: record, info: record, warning: record, error: record }) } };
});

const sentinel = 'SYNTHETIC_SECRET_SENTINEL';
const coordinate = { kt: 'test', kta: ['test'] } as any;
const key = { kt: 'test', pk: sentinel } as const;
let dir: string;
let builder: PathBuilder;
let processor: FileProcessor;
let manager: DirectoryManager;
let options: any;

beforeEach(async () => {
  capture.calls.length = 0;
  dir = await fs.mkdtemp(path.join(os.tmpdir(), `lib-fs-${sentinel}-`));
  builder = new PathBuilder({ globalDirectory: dir, directoryPaths: ['tests'], useJsonExtension: true });
  processor = new FileProcessor();
  manager = new DirectoryManager(dir);
  options = { globalDirectory: dir, encoding: 'utf-8', autoCreateDirectories: true, fileMode: 0o644 };
});
afterEach(async () => { await fs.rm(dir, { recursive: true, force: true }); });

function assertSafeLogs() {
  expect(capture.calls.length).toBeGreaterThan(0);
  for (const args of capture.calls) {
    expect(args).toHaveLength(1);
    expect(typeof args[0]).toBe('string');
    expect(args[0]).not.toContain(sentinel);
    expect(args[0]).not.toContain(dir);
  }
}

describe('filesystem log redaction', () => {
  it('handles duplicate creates without logging item, key, path or backend error', async () => {
    const item = { pk: sentinel, name: sentinel } as any;
    await create(item, undefined, builder, processor, manager, coordinate, options);
    const file = builder.buildPath(key);
    const before = await fs.readFile(file, 'utf8');
    await expect(create(item, undefined, builder, processor, manager, coordinate, options)).rejects.toMatchObject({ code: 'EEXIST' });
    expect(await fs.readFile(file, 'utf8')).toBe(before);
    assertSafeLogs();
  });

  it('does not log malformed content, paths or parser errors and preserves behavior', async () => {
    const file = builder.buildPath(key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const bad = `{ ${sentinel}`;
    await fs.writeFile(file, bad);
    expect(await get(key, builder, processor, coordinate, options)).toBeNull();
    await expect(update(key, { name: sentinel } as any, undefined, builder, processor, manager, coordinate, options)).rejects.toThrow('deserialize');
    expect(await fs.readFile(file, 'utf8')).toBe(bad);
    assertSafeLogs();
  });

  it('preserves read and update errors without logging their messages or stacks', async () => {
    const file = builder.buildPath(key);
    await fs.mkdir(file, { recursive: true });
    await expect(get(key, builder, processor, coordinate, options)).rejects.toMatchObject({ code: 'EISDIR' });
    await expect(update(key, { name: sentinel } as any, undefined, builder, processor, manager, coordinate, options)).rejects.toMatchObject({ code: 'EISDIR' });
    assertSafeLogs();
  });
});

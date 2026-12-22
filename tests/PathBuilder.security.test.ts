import { describe, expect, it } from 'vitest';
import { PathBuilder } from '../src/PathBuilder';

describe('PathBuilder input boundaries', () => {
  const builder = new PathBuilder({ globalDirectory: '/data/app', directoryPaths: ['users'], kta: ['user'] });
  const key = { kt: 'user', pk: 'alice' } as any;

  it('rejects path traversal in key and location segments', () => {
    expect(() => builder.buildPath({ kt: 'user', pk: '../../outside' } as any)).toThrow();
    expect(() => builder.buildPath({ kt: 'user', pk: 'bob', loc: [{ kt: 'team', lk: '../outside' }] } as any)).toThrow();
    expect(() => builder.buildDirectoryFromLocations([{ kt: 'team', lk: '../outside' }])).toThrow();
  });

  it('rejects malformed identifiers without coercing them to filenames', () => {
    for (const value of [null, undefined, {}, [], true, NaN, Infinity, -Infinity, '']) {
      expect(() => builder.buildPath({ kt: 'user', pk: value } as any)).toThrow();
      expect(() => builder.buildDirectoryFromLocations([{ kt: 'team', lk: value }])).toThrow();
    }
    expect(builder.buildPath({ kt: 'user', pk: 0 } as any)).toBe('/data/app/users/0.json');
    expect(builder.buildDirectoryFromLocations([{ kt: 'team', lk: 0 }])).toBe('/data/app/team/0');
  });

  it('rejects traversal and separators in file labels and filenames', () => {
    expect(() => builder.buildLabelDirectory(key, '../outside')).toThrow();
    expect(() => builder.buildFilePath(key, 'images', '../../outside')).toThrow();
    expect(() => builder.buildFilePath(key, 'images', 'foo\\bar')).toThrow();
  });

  it('rejects parsing paths outside the configured root', () => {
    expect(builder.parsePathToKey('/data/other/users/alice.json')).toBeNull();
    expect(builder.parseLocationsFromPath('/data/other/users/alice.json')).toEqual([]);
  });
});

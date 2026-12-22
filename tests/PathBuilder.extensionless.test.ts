import { describe, expect, it } from 'vitest';
import { PathBuilder } from '../src/PathBuilder';

describe('extensionless path identity', () => {
  it.each([true, false])('round trips a key ending in .json with extension=%s', (useJsonExtension) => {
    const builder = new PathBuilder({ globalDirectory: '/data', directoryPaths: ['users'], kta: ['user'], useJsonExtension });
    const key = { kt: 'user', pk: 'report.json' };
    expect(builder.parsePathToKey(builder.buildPath(key))).toEqual(key);
  });
});

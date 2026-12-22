import { isDeepStrictEqual } from 'node:util';

/** Reject contradictory identity rather than silently moving or relabelling data. */
export class IdentityConflictError extends Error {
  constructor() { super('Item identity conflicts with its filesystem key'); }
}

type Key = { kt: string; pk: string | number; loc?: unknown };

/** Validate coordinate-specific identity before filesystem access. */
export function assertLocations(locations: unknown, kta: readonly string[]): void {
  const expected = kta.slice(1);
  if (typeof locations === 'undefined' && expected.length === 0) return;
  if (!Array.isArray(locations) || locations.length !== expected.length) throw new IdentityConflictError();
  for (let i = 0; i < expected.length; i++) {
    const location = locations[i];
    if (!location || typeof location !== 'object' || Array.isArray(location) ||
        location.kt !== expected[i] || !validIdentifier(location.lk)) throw new IdentityConflictError();
  }
}

function validIdentifier(value: unknown): boolean {
  return (typeof value === 'string' && value.length > 0) ||
    (typeof value === 'number' && Number.isFinite(value));
}

export function assertKey(key: unknown, kta: readonly string[]): void {
  if (!key || typeof key !== 'object' || Array.isArray(key)) throw new IdentityConflictError();
  const candidate = key as Record<string, unknown>;
  if (candidate.kt !== kta[0] || !validIdentifier(candidate.pk)) throw new IdentityConflictError();
  assertLocations(candidate.loc, kta);
}

export function assertIdentity(item: any, key: Key): void {
  if (typeof key.pk === 'number' && !Number.isFinite(key.pk)) throw new IdentityConflictError();
  if (typeof item.kt !== 'undefined' && item.kt !== key.kt) throw new IdentityConflictError();
  if (typeof item.pk !== 'undefined' && item.pk !== key.pk) throw new IdentityConflictError();
  if (typeof item.loc !== 'undefined' && !isDeepStrictEqual(item.loc, key.loc)) throw new IdentityConflictError();
  if (typeof item.key !== 'undefined' && !isDeepStrictEqual(item.key, key)) throw new IdentityConflictError();
}

/** Return canonical identity alongside legacy fields; never mutate the source object. */
export function withIdentity<T>(item: T, key: Key): T {
  assertIdentity(item, key);
  return { ...item, key, kt: key.kt, pk: key.pk, ...(typeof key.loc !== 'undefined' ? { loc: key.loc } : {}) };
}

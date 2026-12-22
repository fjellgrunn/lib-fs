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

export function validIdentifier(value: unknown): boolean {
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

/** Validate caller and hook-provided create identity before filesystem access. */
export function assertCreateIdentity(item: any, options: any, kta: readonly string[]): void {
  if (typeof item?.key !== 'undefined') assertKey(item.key, kta);
  if (typeof options?.key !== 'undefined') assertKey(options.key, kta);
  if (typeof options?.locations !== 'undefined') assertLocations(options.locations, kta);
  if (typeof item?.kt !== 'undefined' && item.kt !== kta[0]) throw new IdentityConflictError();
  if (typeof item?.pk !== 'undefined' && !validIdentifier(item.pk)) throw new IdentityConflictError();
  if (typeof item?.loc !== 'undefined') assertLocations(item.loc, kta);
  if (item?.key) assertIdentity(item, item.key);
  if (options?.key) {
    assertIdentity(item, options.key);
    if (item?.key && !isDeepStrictEqual(item.key, options.key)) throw new IdentityConflictError();
  }
  const key = options?.key ?? item?.key;
  if (key && typeof options?.locations !== 'undefined' &&
      !isDeepStrictEqual(options.locations, key.loc ?? [])) throw new IdentityConflictError();
  if (typeof item?.loc !== 'undefined' && typeof options?.locations !== 'undefined' &&
      !isDeepStrictEqual(item.loc, options.locations)) throw new IdentityConflictError();
}

/** Validate update identity on both sides of the library hook boundary. */
export function assertUpdateIdentity(key: any, item: any, kta: readonly string[]): void {
  assertKey(key, kta);
  const updateData = { ...item };
  // Historic updates take flat primary identity from the path, not the payload.
  delete updateData.kt;
  delete updateData.pk;
  withStoredIdentity(updateData, key, kta);
}

/** Validate update-compatible identity before an upsert can read or invoke hooks. */
export function assertUpsertIdentity(key: any, item: any, locations: any, kta: readonly string[]): void {
  assertUpdateIdentity(key, item, kta);
  if (typeof locations !== 'undefined') {
    assertLocations(locations, kta);
    if (!isDeepStrictEqual(locations, key.loc ?? [])) throw new IdentityConflictError();
  }
}

/** Match a path string only to the exact string representation of a stored number. */
function pathValueMatches(requested: unknown, stored: unknown): boolean {
  return isDeepStrictEqual(requested, stored) ||
    (typeof requested === 'string' && typeof stored === 'number' && Number.isFinite(stored) && requested === String(stored));
}

/** Resolve a read against persisted identity without changing its representation. */
export function withStoredIdentity<T>(item: T, requested: Key, kta: readonly string[]): T {
  const value = item as any;
  const stored: Key = value.key ?? {
    kt: value.kt ?? requested.kt,
    pk: value.pk ?? requested.pk,
    ...(typeof value.loc !== 'undefined' ? { loc: value.loc } :
      typeof requested.loc !== 'undefined' ? { loc: requested.loc } : {})
  };
  assertKey(stored, kta);
  assertIdentity(value, stored);
  if (stored.kt !== requested.kt || !pathValueMatches(requested.pk, stored.pk)) throw new IdentityConflictError();
  const actualLocations = stored.loc as any[] | undefined;
  const requestedLocations = requested.loc as any[] | undefined;
  if (actualLocations || requestedLocations) {
    if (!actualLocations || !requestedLocations || actualLocations.length !== requestedLocations.length) throw new IdentityConflictError();
    for (let i = 0; i < actualLocations.length; i++) {
      if (actualLocations[i].kt !== requestedLocations[i].kt ||
          !pathValueMatches(requestedLocations[i].lk, actualLocations[i].lk)) throw new IdentityConflictError();
    }
  }
  return withIdentity(item, stored);
}

/** Return canonical identity alongside legacy fields; never mutate the source object. */
export function withIdentity<T>(item: T, key: Key): T {
  assertIdentity(item, key);
  return { ...item, key, kt: key.kt, pk: key.pk, ...(typeof key.loc !== 'undefined' ? { loc: key.loc } : {}) };
}

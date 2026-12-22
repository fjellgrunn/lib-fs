import { isDeepStrictEqual } from 'node:util';

/** Reject contradictory identity rather than silently moving or relabelling data. */
export class IdentityConflictError extends Error {
  constructor() { super('Item identity conflicts with its filesystem key'); }
}

type Key = { kt: string; pk: string | number; loc?: unknown };

export function assertIdentity(item: any, key: Key): void {
  if (item.kt !== undefined && item.kt !== key.kt) throw new IdentityConflictError();
  if (item.pk !== undefined && item.pk !== key.pk) throw new IdentityConflictError();
  if (item.loc !== undefined && !isDeepStrictEqual(item.loc, key.loc)) throw new IdentityConflictError();
  if (item.key !== undefined && !isDeepStrictEqual(item.key, key)) throw new IdentityConflictError();
}

/** Return canonical identity alongside legacy fields; never mutate the source object. */
export function withIdentity<T>(item: T, key: Key): T {
  assertIdentity(item, key);
  return { ...item, key, kt: key.kt, pk: key.pk, ...(key.loc !== undefined ? { loc: key.loc } : {}) };
}

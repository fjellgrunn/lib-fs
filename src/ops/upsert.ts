import { ComKey, Coordinate, Item, LocKeyArray, PriKey, UpdateOptions } from '@fjell/types';

import { PathBuilder } from '../PathBuilder.js';
import { FileProcessor } from '../FileProcessor.js';
import { DirectoryManager } from '../DirectoryManager.js';
import { Options } from '../Options.js';
import FSLogger from '../logger.js';
import { get } from './get.js';
import { create, CreateOptions } from './create.js';
import { update } from './update.js';
import { assertLocations, IdentityConflictError } from '../identity.js';
import { isDeepStrictEqual } from 'node:util';

const logger = FSLogger.get('ops', 'upsert');

/**
 * Update an item if it exists, create if it doesn't
 */
export async function upsert<
  V extends Item<S, L1, L2, L3, L4, L5>,
  S extends string,
  L1 extends string = never,
  L2 extends string = never,
  L3 extends string = never,
  L4 extends string = never,
  L5 extends string = never
>(
  key: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>,
  item: Partial<Item<S, L1, L2, L3, L4, L5>>,
  locations: LocKeyArray<L1, L2, L3, L4, L5> | undefined,
  updateOptions: UpdateOptions | undefined,
  pathBuilder: PathBuilder,
  fileProcessor: FileProcessor,
  directoryManager: DirectoryManager,
  coordinate: Coordinate<S, L1, L2, L3, L4, L5>,
  fsOptions: Options<V, S, L1, L2, L3, L4, L5>
): Promise<V> {
  logger.default('upsert', { key, item, locations, updateOptions });

  if (typeof locations !== 'undefined') {
    assertLocations(locations, coordinate.kta);
    if (!isDeepStrictEqual(locations, 'loc' in key ? key.loc : [])) throw new IdentityConflictError();
  }

  // Only a genuine ENOENT from the strict read is treated as absence.
  const existing = await get<V, S, L1, L2, L3, L4, L5>(
    key, pathBuilder, fileProcessor, coordinate, fsOptions, true
  );

  if (existing) {
    // Item exists - update with provided merge strategy
    logger.default('Item exists, updating', { key });
    return await update<V, S, L1, L2, L3, L4, L5>(
      key,
      item,
      updateOptions,
      pathBuilder,
      fileProcessor,
      directoryManager,
      coordinate,
      fsOptions
    );
  } else {
    // Item doesn't exist - create (options are ignored for creation)
    logger.default('Item does not exist, creating', { key });
    const createOptions: CreateOptions<S, L1, L2, L3, L4, L5> = {
      key,
      locations
    };

    return await create<V, S, L1, L2, L3, L4, L5>(
      item,
      createOptions,
      pathBuilder,
      fileProcessor,
      directoryManager,
      coordinate,
      fsOptions
    );
  }
}


import * as fs from 'fs/promises';
import { ComKey, Coordinate, Item, LocKeyArray, PriKey } from '@fjell/types';
import { PathBuilder } from '../PathBuilder.js';
import { FileProcessor } from '../FileProcessor.js';
import { DirectoryManager } from '../DirectoryManager.js';
import { Options } from '../Options.js';
import FSLogger from '../logger.js';
import { v4 as uuidv4 } from 'uuid';
import { assertCreateIdentity, assertKey, assertLocations, IdentityConflictError, withIdentity } from '../identity.js';
import { isDeepStrictEqual } from 'node:util';

const logger = FSLogger.get('ops', 'create');

export interface CreateOptions<
  S extends string,
  L1 extends string = never,
  L2 extends string = never,
  L3 extends string = never,
  L4 extends string = never,
  L5 extends string = never
> {
  key?: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>;
  locations?: LocKeyArray<L1, L2, L3, L4, L5>;
}

/**
 * Create a new item on filesystem
 */
export async function create<
  V extends Item<S, L1, L2, L3, L4, L5>,
  S extends string,
  L1 extends string = never,
  L2 extends string = never,
  L3 extends string = never,
  L4 extends string = never,
  L5 extends string = never
>(
  item: Partial<Item<S, L1, L2, L3, L4, L5>>,
  createOptions: CreateOptions<S, L1, L2, L3, L4, L5> | undefined,
  pathBuilder: PathBuilder,
  fileProcessor: FileProcessor,
  directoryManager: DirectoryManager,
  coordinate: Coordinate<S, L1, L2, L3, L4, L5>,
  fsOptions: Options<V, S, L1, L2, L3, L4, L5>
): Promise<V> {
  logger.default('create', { item, createOptions });

  try {
    assertCreateIdentity(item, createOptions, coordinate.kta);
    // Generate key if not provided
    let key: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>;
    
    if (createOptions?.key || item.key) {
      key = (createOptions?.key ?? item.key) as PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>;
    } else {
      // Generate UUID for pk if not provided
      const pk = (item.pk ?? uuidv4()) as string | number;
      const kt = coordinate.kta[0] as S;
      
      if (createOptions?.locations && createOptions.locations.length > 0) {
        // Create ComKey
        key = {
          kt,
          pk,
          loc: createOptions.locations
        } as ComKey<S, L1, L2, L3, L4, L5>;
      } else {
        // Create PriKey
        key = { kt, pk } as PriKey<S>;
      }
    }

    // Merge item with key data
    assertKey(key, coordinate.kta);
    if (typeof createOptions?.locations !== 'undefined') assertLocations(createOptions.locations, coordinate.kta);
    if (createOptions?.locations && !isDeepStrictEqual(createOptions.locations, 'loc' in key ? key.loc : [])) {
      throw new IdentityConflictError();
    }
    const fullItem = withIdentity(item, key) as V;

    // Serialize item
    const content = fileProcessor.serialize(fullItem);
    logger.default('Serialized item', { size: content.length });

    // Build path
    const path = pathBuilder.buildPath(key);
    logger.default('Built path', { path });

    // Ensure parent directory exists
    if (fsOptions.autoCreateDirectories) {
      await directoryManager.ensureNestedDirectories(path);
    }

    // Write to file
    await fs.writeFile(path, content, {
      encoding: fsOptions.encoding || 'utf-8',
      mode: fsOptions.fileMode || 0o644,
      flag: 'wx'
    });

    logger.default('Created item', { path });
    return fullItem;
  } catch (error) {
    logger.error('Error creating item', { item, error });
    throw error;
  }
}


import * as fs from 'fs/promises';
import { ComKey, Coordinate, Item, PriKey } from '@fjell/types';
import { PathBuilder } from '../PathBuilder.js';
import { FileProcessor } from '../FileProcessor.js';
import { Options } from '../Options.js';
import FSLogger from '../logger.js';
import { IdentityConflictError, withIdentity } from '../identity.js';

const logger = FSLogger.get('ops', 'get');

/**
 * Get a single item by key from filesystem
 */
export async function get<
  V extends Item<S, L1, L2, L3, L4, L5>,
  S extends string,
  L1 extends string = never,
  L2 extends string = never,
  L3 extends string = never,
  L4 extends string = never,
  L5 extends string = never
>(
  key: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>,
  pathBuilder: PathBuilder,
  fileProcessor: FileProcessor,
  coordinate: Coordinate<S, L1, L2, L3, L4, L5>,
  options: Options<V, S, L1, L2, L3, L4, L5>,
  strict = false
): Promise<V | null> {
  logger.default('get', { key });

  try {
    if (key.kt !== coordinate.kta[0]) throw new IdentityConflictError();
    // Build the file path
    const path = pathBuilder.buildPath(key);
    logger.default('Built path', { path });

    // Preserve the historical public access check; mutations use strict reads.
    if (!strict) {
      try {
        await fs.access(path, fs.constants.F_OK);
      } catch {
        return null;
      }
    }
    let content: string;
    try {
      content = await fs.readFile(path, options.encoding || 'utf-8');
    } catch (error: any) {
      if (strict && error?.code === 'ENOENT') return null;
      throw error;
    }
    logger.default('Read file', { size: content.length });

    // Deserialize
    const item = fileProcessor.deserialize<V>(content, coordinate as any);
    
    if (!item) {
      logger.error('Failed to deserialize item', { path });
      if (!strict) return null;
      throw new Error(`Failed to deserialize filesystem item at ${path}`);
    }

    return withIdentity(item, key);
  } catch (error) {
    logger.error('Error getting item', { key, error });
    throw error;
  }
}


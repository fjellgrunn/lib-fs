import { AllOptions, ComKey, Item, ItemQuery, LocKeyArray, PriKey } from '@fjell/types';
import * as Library from '@fjell/lib';
import { Definition } from './Definition.js';
import { PathBuilder } from './PathBuilder.js';
import { FileProcessor } from './FileProcessor.js';
import { DirectoryManager } from './DirectoryManager.js';
import * as ops from './ops/index.js';
import FSLogger from './logger.js';
import { Registry } from '@fjell/lib';
import { assertCreateIdentity, assertKey, assertLocations, assertUpdateIdentity, assertUpsertIdentity } from './identity.js';

const logger = FSLogger.get('Operations');

/**
 * Create Operations implementation for Filesystem Library
 */
export const createOperations = <
  V extends Item<S, L1, L2, L3, L4, L5>,
  S extends string,
  L1 extends string = never,
  L2 extends string = never,
  L3 extends string = never,
  L4 extends string = never,
  L5 extends string = never
>(
    definition: Definition<V, S, L1, L2, L3, L4, L5>,
    _registry?: Registry
  ): Library.Operations<V, S, L1, L2, L3, L4, L5> => {
  logger.default('createOperations', {
    globalDirectory: definition.globalDirectory,
    coordinate: definition.coordinate
  });

  // Create PathBuilder, FileProcessor, and DirectoryManager instances
  const pathBuilder = new PathBuilder({
    globalDirectory: definition.globalDirectory,
    directoryPaths: definition.directoryPaths,
    kta: definition.coordinate.kta.map(String), // Pass kta for proper key type mapping
    useJsonExtension: definition.options.useJsonExtension
  });

  const fileProcessor = new FileProcessor(definition.options.prettyPrint || false);

  const directoryManager = new DirectoryManager(
    definition.globalDirectory,
    definition.options.directoryMode || 0o755
  );

  const { options, coordinate } = definition;

  // Create implementation operations (core CRUD and query operations)
  const implOps: Library.ImplementationOperations<V, S, L1, L2, L3, L4, L5> = {
    get: async (key: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>) => {
      return ops.get<V, S, L1, L2, L3, L4, L5>(
        key,
        pathBuilder,
        fileProcessor,
        coordinate,
        options
      );
    },

    create: async (
      item: Partial<Item<S, L1, L2, L3, L4, L5>>,
      createOptions?: ops.CreateOptions<S, L1, L2, L3, L4, L5>
    ) => {
      return ops.create<V, S, L1, L2, L3, L4, L5>(
        item,
        createOptions,
        pathBuilder,
        fileProcessor,
        directoryManager,
        coordinate,
        options
      );
    },

    update: async (
      key: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>,
      item: Partial<Item<S, L1, L2, L3, L4, L5>>,
      updateOptions?: ops.UpdateOptions
    ) => {
      assertUpdateIdentity(key, item, coordinate.kta);
      return ops.update<V, S, L1, L2, L3, L4, L5>(
        key,
        item,
        updateOptions,
        pathBuilder,
        fileProcessor,
        directoryManager,
        coordinate,
        options
      );
    },

    upsert: async (
      key: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>,
      item: Partial<Item<S, L1, L2, L3, L4, L5>>,
      locations?: LocKeyArray<L1, L2, L3, L4, L5>,
      updateOptions?: ops.UpdateOptions
    ) => {
      assertUpsertIdentity(key, item, locations, coordinate.kta);
      return ops.upsert<V, S, L1, L2, L3, L4, L5>(
        key,
        item,
        locations,
        updateOptions,
        pathBuilder,
        fileProcessor,
        directoryManager,
        coordinate,
        options
      );
    },

    remove: async (key: PriKey<S> | ComKey<S, L1, L2, L3, L4, L5>) => {
      return ops.remove<V, S, L1, L2, L3, L4, L5>(
        key,
        pathBuilder,
        fileProcessor,
        coordinate,
        options
      );
    },

    all: async (
      query?: ItemQuery,
      locations?: LocKeyArray<L1, L2, L3, L4, L5> | [],
      allOptions?: AllOptions
    ) => {
      return ops.all<V, S, L1, L2, L3, L4, L5>(
        query,
        locations,
        pathBuilder,
        fileProcessor,
        directoryManager,
        coordinate,
        allOptions
      );
    },

    one: async (
      query?: ItemQuery,
      locations?: LocKeyArray<L1, L2, L3, L4, L5> | []
    ) => {
      return ops.one<V, S, L1, L2, L3, L4, L5>(
        query,
        locations,
        pathBuilder,
        fileProcessor,
        directoryManager,
        coordinate
      );
    },

    // Find operations - execute user-defined finders
    find: async (finder: string, params: any = {}, locations?: any, findOptions?: any) => {
      if (!options.finders || !options.finders[finder]) {
        const availableFinders = options.finders ? Object.keys(options.finders) : [];
        logger.error('Finder not found', {
          component: 'lib-fs',
          operation: 'find',
          requestedFinder: finder,
          availableFinders,
          suggestion: availableFinders.length > 0
            ? `Use one of: ${availableFinders.join(', ')}`
            : 'Define finders in your library options',
          coordinate: JSON.stringify(definition.coordinate)
        });
        throw new Error(
          `Finder '${finder}' not found. ` +
          (availableFinders.length > 0
            ? `Available finders: ${availableFinders.join(', ')}`
            : 'No finders defined.')
        );
      }
      
      // Execute user's finder function - pass findOptions for opt-in pagination support
      // Finder can return FindOperationResult<V> (opt-in) or V[] (legacy)
      // Type assertion needed because FinderMethod type from @fjell/lib may be stale
      return (options.finders[finder] as any)(params, locations, findOptions);
    },

    findOne: async (finder: string, params: any = {}, locations?: any) => {
      if (!options.finders || !options.finders[finder]) {
        const availableFinders = options.finders ? Object.keys(options.finders) : [];
        logger.error('Finder not found', {
          component: 'lib-fs',
          operation: 'findOne',
          requestedFinder: finder,
          availableFinders,
          suggestion: availableFinders.length > 0
            ? `Use one of: ${availableFinders.join(', ')}`
            : 'Define finders in your library options',
          coordinate: JSON.stringify(definition.coordinate)
        });
        throw new Error(
          `Finder '${finder}' not found. ` +
          (availableFinders.length > 0
            ? `Available finders: ${availableFinders.join(', ')}`
            : 'No finders defined.')
        );
      }
      
      // Call finder with limit: 1 and extract first item
      // Type assertion needed because FinderMethod type from @fjell/lib may be stale
      const result = await (options.finders[finder] as any)(params, locations, { limit: 1 });
      // Handle both FindOperationResult and V[] return types
      if (result && typeof result === 'object' && 'items' in result && 'metadata' in result) {
        return result.items.length > 0 ? result.items[0] : null;
      }
      const results = result as V[];
      return results && results.length > 0 ? results[0] : null;
    }
  };

  // Wrap with hooks, validation, and extended operations using @fjell/lib wrapper
  const wrapped = Library.wrapOperations(implOps as any, options, coordinate, _registry || ({} as Registry));
  const create = wrapped.create;
  wrapped.create = async (item: any, createOptions?: any) => {
    assertCreateIdentity(item, createOptions, coordinate.kta);
    return create(item, createOptions);
  };
  const update = wrapped.update;
  wrapped.update = async (key: any, item: any, updateOptions?: any) => {
    assertUpdateIdentity(key, item, coordinate.kta);
    return update(key, item, updateOptions);
  };
  const get = wrapped.get;
  wrapped.get = async (key: any) => {
    assertKey(key, coordinate.kta);
    return get(key);
  };
  const upsert = wrapped.upsert;
  wrapped.upsert = async (key: any, item: any, locations?: any, updateOptions?: any) => {
    assertUpsertIdentity(key, item, locations, coordinate.kta);
    // An explicit key owns legacy flat identity on both create and update paths.
    const payload = { ...item };
    delete payload.kt;
    delete payload.pk;
    return upsert(key, payload, locations, updateOptions);
  };
  const all = wrapped.all;
  wrapped.all = async (query?: any, locations?: any, allOptions?: any) => {
    if (typeof locations !== 'undefined') assertLocations(locations, coordinate.kta);
    return all(query, locations, allOptions);
  };
  const one = wrapped.one;
  wrapped.one = async (query?: any, locations?: any) => {
    if (typeof locations !== 'undefined') assertLocations(locations, coordinate.kta);
    return one(query, locations);
  };
  const remove = wrapped.remove;
  wrapped.remove = async (key: any) => {
    assertKey(key, coordinate.kta);
    return remove(key);
  };
  const find = wrapped.find;
  const findOne = wrapped.findOne;
  wrapped.find = async (finder: any, params?: any, locations?: any, findOptions?: any) => {
    if (typeof locations !== 'undefined') assertLocations(locations, coordinate.kta);
    return find(finder, params, locations, findOptions);
  };
  wrapped.findOne = async (finder: any, params?: any, locations?: any) => {
    if (typeof locations !== 'undefined') assertLocations(locations, coordinate.kta);
    return findOne(finder, params, locations);
  };
  return wrapped;
};

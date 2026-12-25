import { Coordinate, Item } from '@fjell/types';
import FSLogger from './logger.js';

const logger = FSLogger.get('FileProcessor');

export class FileProcessor {
  private prettyPrint: boolean;

  constructor(prettyPrint: boolean = false) {
    this.prettyPrint = prettyPrint;
  }

  /**
   * Serialize item to JSON string
   */
  serialize(item: Item<any, any, any, any, any, any>): string {
    try {
      if (this.prettyPrint) {
        return JSON.stringify(item, null, 2);
      }
      return JSON.stringify(item);
    } catch (error: any) {
      logger.error('Failed to serialize item for filesystem storage');
      throw new Error(
        `Failed to serialize item for filesystem storage: ${error?.message || error}. ` +
        `Item: ${item ? `${item.kt}/${item.pk}` : 'undefined'}. ` +
        `Suggestion: Remove non-serializable values from item data.`
      );
    }
  }

  /**
   * Deserialize JSON string to item
   */
  deserialize<V extends Item<any, any, any, any, any, any>>(
    content: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    coordinate: Coordinate<any, any, any, any, any, any>
  ): V | null {
    try {
      const item = JSON.parse(content) as V;
      
      // Basic validation
      if (!this.validateItemStructure(item)) {
        logger.warning('Invalid item structure');
        return null;
      }

      return item;
    } catch {
      logger.error('Failed to deserialize item');
      return null;
    }
  }

  /**
   * Validate item structure
   */
  validateItemStructure(item: Item<any, any, any, any, any, any>): boolean {
    // Basic validation - item must have kt and pk
    if (!item || typeof item !== 'object') {
      return false;
    }

    if (!item.kt || typeof item.kt !== 'string') {
      logger.warning('Item missing or invalid kt');
      return false;
    }

    if ((typeof item.pk !== 'string' || item.pk.length === 0) &&
      (typeof item.pk !== 'number' || !Number.isFinite(item.pk))) {
      logger.warning('Item missing or invalid pk');
      return false;
    }

    return true;
  }
}


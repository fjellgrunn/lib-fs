// Main exports for @fjell/lib-fs
export * from './FilesystemLibrary.js';
export * from './FilesystemLibraryFactory.js';
export * from './Options.js';
export * from './types/Files.js';
export type { Definition } from './Definition.js';

// Re-export commonly used types from @fjell/types for convenience
export type { PriKey, ComKey, Item } from '@fjell/types';

// Export specialized helpers
export { createPrimaryFilesystemLibrary } from './primary/FilesystemLibrary.js';
export { createContainedFilesystemLibrary } from './contained/FilesystemLibrary.js';

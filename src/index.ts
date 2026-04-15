export { diffTrees } from './diff.js';
export { DiffCapture, loadSnapshot, saveSnapshot } from './capture.js';
export { formatDiff } from './format.js';
export { serialize, deserialize } from './serialize.js';
export { expectNoDiff, expectOnlyFocusChanged } from './assertions.js';

export type {
  TreeDiff,
  NodeSummary,
  NodeChange,
  AttrChange,
  NodeMove,
  DiffOptions,
  FormatOptions,
  SerializedNode,
} from './types.js';

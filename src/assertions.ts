import type { TreeDiff } from './types.js';
import { formatDiff } from './format.js';

const FOCUS_ATTRS = new Set(['focused', 'focusedChild']);

export function expectNoDiff(diff: TreeDiff): void {
  const hasChanges =
    diff.added.length > 0 ||
    diff.removed.length > 0 ||
    diff.changed.length > 0 ||
    diff.moved.length > 0;

  if (hasChanges) {
    throw new Error(`Expected no diff, but found changes:\n${formatDiff(diff)}`);
  }
}

export function expectOnlyFocusChanged(diff: TreeDiff): void {
  if (diff.added.length > 0) {
    throw new Error(
      `Expected only focus changes, but ${diff.added.length} node(s) were added:\n${formatDiff(diff)}`,
    );
  }
  if (diff.removed.length > 0) {
    throw new Error(
      `Expected only focus changes, but ${diff.removed.length} node(s) were removed:\n${formatDiff(diff)}`,
    );
  }
  if (diff.moved.length > 0) {
    throw new Error(
      `Expected only focus changes, but ${diff.moved.length} node(s) were moved:\n${formatDiff(diff)}`,
    );
  }

  for (const change of diff.changed) {
    const nonFocusChanges = change.changes.filter((c) => !FOCUS_ATTRS.has(c.key));
    if (nonFocusChanges.length > 0) {
      const keys = nonFocusChanges.map((c) => c.key).join(', ');
      throw new Error(
        `Expected only focus changes, but ${change.path} had non-focus changes: ${keys}\n${formatDiff(diff)}`,
      );
    }
  }
}

import { describe, it, expect } from 'vitest';
import { formatDiff } from '../format.js';
import type { TreeDiff } from '../types.js';

function emptyDiff(): TreeDiff {
  return { added: [], removed: [], changed: [], moved: [], unchanged: 0 };
}

describe('formatDiff', () => {
  describe('full format', () => {
    it('shows summary line', () => {
      const diff: TreeDiff = {
        added: [{ path: 'Root > New', tag: 'New', attrs: { text: 'hi' } }],
        removed: [],
        changed: [],
        moved: [],
        unchanged: 5,
      };
      const out = formatDiff(diff);
      expect(out).toContain('1 added');
      expect(out).toContain('0 removed');
      expect(out).toContain('5 unchanged');
    });

    it('shows added nodes with attrs', () => {
      const diff: TreeDiff = {
        ...emptyDiff(),
        added: [
          { path: 'Root > Banner', tag: 'Banner', attrs: { text: 'Sale' } },
        ],
      };
      const out = formatDiff(diff);
      expect(out).toContain('Added:');
      expect(out).toContain('+ Root > Banner');
      expect(out).toContain('text="Sale"');
    });

    it('shows removed nodes', () => {
      const diff: TreeDiff = {
        ...emptyDiff(),
        removed: [
          { path: 'Root > OldNode', tag: 'OldNode', attrs: { name: 'old' } },
        ],
      };
      const out = formatDiff(diff);
      expect(out).toContain('Removed:');
      expect(out).toContain('- Root > OldNode');
    });

    it('shows changed attributes with from/to', () => {
      const diff: TreeDiff = {
        ...emptyDiff(),
        changed: [
          {
            path: 'Root > Button#btn',
            tag: 'Button',
            changes: [{ key: 'focused', from: 'false', to: 'true' }],
          },
        ],
      };
      const out = formatDiff(diff);
      expect(out).toContain('Changed:');
      expect(out).toContain('~ Root > Button#btn');
      expect(out).toContain('focused: "false" → "true"');
    });

    it('shows moved nodes', () => {
      const diff: TreeDiff = {
        ...emptyDiff(),
        moved: [
          { path: 'Root > Item#a', tag: 'Item', fromIndex: 0, toIndex: 2 },
        ],
      };
      const out = formatDiff(diff);
      expect(out).toContain('Moved:');
      expect(out).toContain('index 0 → 2');
    });

    it('handles added attribute (from undefined)', () => {
      const diff: TreeDiff = {
        ...emptyDiff(),
        changed: [
          {
            path: 'Root > Widget',
            tag: 'Widget',
            changes: [{ key: 'visible', from: undefined, to: 'true' }],
          },
        ],
      };
      const out = formatDiff(diff);
      expect(out).toContain('(none) → "true"');
    });
  });

  describe('compact format', () => {
    it('shows one-line entries', () => {
      const diff: TreeDiff = {
        added: [
          { path: 'Root > Banner', tag: 'Banner', attrs: { text: 'New' } },
        ],
        removed: [
          { path: 'Root > OldBanner', tag: 'OldBanner', attrs: {} },
        ],
        changed: [
          {
            path: 'Root > Button#btn',
            tag: 'Button',
            changes: [{ key: 'focused', from: 'true', to: 'false' }],
          },
        ],
        moved: [],
        unchanged: 10,
      };
      const out = formatDiff(diff, { compact: true });
      expect(out).toContain('+ ');
      expect(out).toContain('- ');
      expect(out).toContain('~ ');
      expect(out).not.toContain('Tree Diff:');
    });
  });

  it('returns empty-ish output for no-change diff', () => {
    const diff = { ...emptyDiff(), unchanged: 42 };
    const out = formatDiff(diff);
    expect(out).toContain('0 added');
    expect(out).toContain('42 unchanged');
    expect(out).not.toContain('Added:');
    expect(out).not.toContain('Removed:');
  });
});

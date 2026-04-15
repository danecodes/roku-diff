import { describe, it, expect } from 'vitest';
import type { UiNode } from '@danecodes/roku-ecp';
import { diffTrees } from '../diff.js';

function node(
  tag: string,
  attrs: Record<string, string> = {},
  children: UiNode[] = [],
): UiNode {
  const n: UiNode = { tag, attrs, children };
  if (attrs.name) n.name = attrs.name;
  if (attrs.id) n.name = attrs.id;
  for (const child of children) {
    child.parent = n;
  }
  return n;
}

describe('diffTrees', () => {
  it('returns empty diff for identical trees', () => {
    const tree = node('Root', {}, [
      node('Child', { name: 'a', text: 'hello' }),
      node('Child', { name: 'b', text: 'world' }),
    ]);
    const diff = diffTrees(tree, tree);
    expect(diff.added).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
    expect(diff.changed).toHaveLength(0);
    expect(diff.moved).toHaveLength(0);
    expect(diff.unchanged).toBe(3);
  });

  it('detects added nodes', () => {
    const before = node('Root', {}, [
      node('Child', { name: 'a' }),
    ]);
    const after = node('Root', {}, [
      node('Child', { name: 'a' }),
      node('Child', { name: 'b' }),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.added).toHaveLength(1);
    expect(diff.added[0].path).toBe('Root > Child#b');
    expect(diff.removed).toHaveLength(0);
  });

  it('detects removed nodes', () => {
    const before = node('Root', {}, [
      node('Child', { name: 'a' }),
      node('Child', { name: 'b' }),
    ]);
    const after = node('Root', {}, [
      node('Child', { name: 'a' }),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.removed).toHaveLength(1);
    expect(diff.removed[0].path).toBe('Root > Child#b');
    expect(diff.added).toHaveLength(0);
  });

  it('detects changed attributes', () => {
    const before = node('Root', {}, [
      node('Button', { name: 'btn', focused: 'false', text: 'OK' }),
    ]);
    const after = node('Root', {}, [
      node('Button', { name: 'btn', focused: 'true', text: 'OK' }),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.changed).toHaveLength(1);
    expect(diff.changed[0].path).toBe('Root > Button#btn');
    expect(diff.changed[0].changes).toEqual([
      { key: 'focused', from: 'false', to: 'true' },
    ]);
  });

  it('detects added and removed attributes', () => {
    const before = node('Root', {}, [
      node('Label', { name: 'lbl', text: 'old' }),
    ]);
    const after = node('Root', {}, [
      node('Label', { name: 'lbl', visible: 'true' }),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.changed).toHaveLength(1);
    const changes = diff.changed[0].changes;
    expect(changes).toContainEqual({ key: 'text', from: 'old', to: undefined });
    expect(changes).toContainEqual({ key: 'visible', from: undefined, to: 'true' });
  });

  it('detects moved nodes', () => {
    const before = node('Root', {}, [
      node('Item', { name: 'first' }),
      node('Item', { name: 'second' }),
    ]);
    const after = node('Root', {}, [
      node('Item', { name: 'second' }),
      node('Item', { name: 'first' }),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.moved).toHaveLength(2);
    const firstMove = diff.moved.find((m) => m.path.includes('first'));
    expect(firstMove).toBeDefined();
    expect(firstMove!.fromIndex).toBe(0);
    expect(firstMove!.toIndex).toBe(1);
  });

  it('matches nodes without names by tag + index', () => {
    const before = node('List', {}, [
      node('Item', { text: 'a' }),
      node('Item', { text: 'b' }),
    ]);
    const after = node('List', {}, [
      node('Item', { text: 'a-changed' }),
      node('Item', { text: 'b' }),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.changed).toHaveLength(1);
    expect(diff.changed[0].changes).toEqual([
      { key: 'text', from: 'a', to: 'a-changed' },
    ]);
  });

  it('handles deeply nested trees', () => {
    const before = node('Root', {}, [
      node('Page', { name: 'home' }, [
        node('Nav', {}, [
          node('Button', { name: 'btn1', focused: 'true' }),
        ]),
      ]),
    ]);
    const after = node('Root', {}, [
      node('Page', { name: 'home' }, [
        node('Nav', {}, [
          node('Button', { name: 'btn1', focused: 'false' }),
        ]),
      ]),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.changed).toHaveLength(1);
    expect(diff.changed[0].path).toBe('Root > Page#home > Nav > Button#btn1');
  });

  describe('filtering', () => {
    it('ignoreAttrs excludes attributes from changes', () => {
      const before = node('Root', {}, [
        node('Widget', { name: 'w', bounds: '0,0,100,100', text: 'hi' }),
      ]);
      const after = node('Root', {}, [
        node('Widget', { name: 'w', bounds: '10,10,110,110', text: 'hi' }),
      ]);
      const diff = diffTrees(before, after, { ignoreAttrs: ['bounds'] });
      expect(diff.changed).toHaveLength(0);
      expect(diff.unchanged).toBe(2);
    });

    it('watchAttrs limits tracked attributes', () => {
      const before = node('Root', {}, [
        node('Widget', {
          name: 'w',
          focused: 'false',
          bounds: '0,0',
          renderTracking: '1',
        }),
      ]);
      const after = node('Root', {}, [
        node('Widget', {
          name: 'w',
          focused: 'true',
          bounds: '10,10',
          renderTracking: '2',
        }),
      ]);
      const diff = diffTrees(before, after, { watchAttrs: ['focused'] });
      expect(diff.changed).toHaveLength(1);
      expect(diff.changed[0].changes).toHaveLength(1);
      expect(diff.changed[0].changes[0].key).toBe('focused');
    });

    it('scope limits diff to a subtree', () => {
      const before = node('Root', {}, [
        node('Header', { name: 'hdr', text: 'old' }),
        node('Content', { name: 'cnt' }, [
          node('Label', { name: 'lbl', text: 'same' }),
        ]),
      ]);
      const after = node('Root', {}, [
        node('Header', { name: 'hdr', text: 'new' }),
        node('Content', { name: 'cnt' }, [
          node('Label', { name: 'lbl', text: 'same' }),
        ]),
      ]);
      const diff = diffTrees(before, after, { scope: 'Root > Content#cnt' });
      expect(diff.changed).toHaveLength(0);
    });
  });

  it('handles empty children arrays', () => {
    const before = node('Root', {});
    const after = node('Root', {});
    const diff = diffTrees(before, after);
    expect(diff.unchanged).toBe(1);
    expect(diff.added).toHaveLength(0);
  });

  it('detects complete subtree addition', () => {
    const before = node('Root', {});
    const after = node('Root', {}, [
      node('Panel', { name: 'p' }, [
        node('Label', { name: 'l', text: 'hello' }),
      ]),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.added).toHaveLength(2);
  });

  it('uses id attribute for identity when name is absent', () => {
    const before = node('Root', {}, [
      node('Button', { id: 'myBtn', text: 'old' }),
    ]);
    const after = node('Root', {}, [
      node('Button', { id: 'myBtn', text: 'new' }),
    ]);
    const diff = diffTrees(before, after);
    expect(diff.changed).toHaveLength(1);
    expect(diff.changed[0].path).toBe('Root > Button#myBtn');
    expect(diff.added).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
  });
});

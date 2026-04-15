import { describe, it, expect } from 'vitest';
import type { UiNode } from '@danecodes/roku-ecp';
import { serialize, deserialize } from '../serialize.js';

function node(
  tag: string,
  attrs: Record<string, string> = {},
  children: UiNode[] = [],
): UiNode {
  const n: UiNode = { tag, attrs, children };
  if (attrs.name) n.name = attrs.name;
  for (const child of children) {
    child.parent = n;
  }
  return n;
}

describe('serialize', () => {
  it('strips parent references', () => {
    const tree = node('Root', {}, [
      node('Child', { name: 'c1', text: 'hello' }),
    ]);
    const serialized = serialize(tree);
    const json = JSON.stringify(serialized);
    expect(json).not.toContain('parent');
  });

  it('preserves tag, attrs, and children structure', () => {
    const tree = node('Root', { visible: 'true' }, [
      node('A', { name: 'a' }),
      node('B', { name: 'b' }, [
        node('C', { text: 'deep' }),
      ]),
    ]);
    const serialized = serialize(tree);
    expect(serialized.tag).toBe('Root');
    expect(serialized.attrs.visible).toBe('true');
    expect(serialized.children).toHaveLength(2);
    expect(serialized.children[1].children[0].tag).toBe('C');
  });
});

describe('deserialize', () => {
  it('reconstructs parent references', () => {
    const data = {
      tag: 'Root',
      attrs: {},
      children: [
        { tag: 'Child', attrs: { name: 'c1' }, children: [] },
      ],
    };
    const tree = deserialize(data);
    expect(tree.parent).toBeUndefined();
    expect(tree.children[0].parent).toBe(tree);
  });

  it('restores name from attrs', () => {
    const data = {
      tag: 'Button',
      attrs: { name: 'myBtn' },
      children: [],
    };
    const tree = deserialize(data);
    expect(tree.name).toBe('myBtn');
  });

  it('restores name from id attr', () => {
    const data = {
      tag: 'Button',
      attrs: { id: 'myBtn' },
      children: [],
    };
    const tree = deserialize(data);
    expect(tree.name).toBe('myBtn');
  });
});

describe('round-trip', () => {
  it('serialize then deserialize produces equivalent tree', () => {
    const original = node('Root', {}, [
      node('Page', { name: 'home' }, [
        node('Nav', {}, [
          node('Button', { name: 'btn1', focused: 'true', text: 'Home' }),
          node('Button', { name: 'btn2', focused: 'false', text: 'Browse' }),
        ]),
        node('Content', { name: 'cnt' }, [
          node('Label', { text: 'Welcome' }),
        ]),
      ]),
    ]);

    const serialized = serialize(original);
    const json = JSON.stringify(serialized);
    const parsed = JSON.parse(json);
    const restored = deserialize(parsed);

    expect(restored.tag).toBe('Root');
    expect(restored.children[0].tag).toBe('Page');
    expect(restored.children[0].name).toBe('home');
    expect(restored.children[0].parent).toBe(restored);

    const nav = restored.children[0].children[0];
    expect(nav.tag).toBe('Nav');
    expect(nav.children).toHaveLength(2);
    expect(nav.children[0].attrs.focused).toBe('true');
    expect(nav.children[1].parent).toBe(nav);
  });

  it('round-trip produces diffable trees', async () => {
    const tree = node('Root', {}, [
      node('Item', { name: 'a', text: 'hello' }),
    ]);

    const restored = deserialize(JSON.parse(JSON.stringify(serialize(tree))));

    const { diffTrees } = await import('../diff.js');
    const diff = diffTrees(tree, restored);
    expect(diff.added).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
    expect(diff.changed).toHaveLength(0);
  });
});

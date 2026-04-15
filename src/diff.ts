import type { UiNode } from '@danecodes/roku-ecp';
import type {
  TreeDiff,
  NodeSummary,
  NodeChange,
  NodeMove,
  AttrChange,
  DiffOptions,
} from './types.js';

interface IdentifiedNode {
  node: UiNode;
  identity: string;
  path: string;
  index: number;
  parentIdentity: string;
}

function nodeLabel(node: UiNode): string {
  const name = node.name || node.attrs.name || node.attrs.id;
  return name ? `${node.tag}#${name}` : node.tag;
}

function buildIdentityMap(
  node: UiNode,
  parentIdentity: string,
  parentPath: string,
  index: number,
  map: Map<string, IdentifiedNode>,
) {
  const name = node.name || node.attrs.name || node.attrs.id;
  const key = name ? `${node.tag}:${name}` : `${node.tag}:${index}`;
  const identity = parentIdentity ? `${parentIdentity}/${key}` : key;
  const label = nodeLabel(node);
  const path = parentPath ? `${parentPath} > ${label}` : label;

  map.set(identity, { node, identity, path, index, parentIdentity });

  for (let i = 0; i < node.children.length; i++) {
    buildIdentityMap(node.children[i], identity, path, i, map);
  }
}

function summarize(node: UiNode, path: string): NodeSummary {
  return { path, tag: node.tag, attrs: { ...node.attrs } };
}

function diffAttrs(
  before: Record<string, string>,
  after: Record<string, string>,
  options: DiffOptions,
): AttrChange[] {
  const changes: AttrChange[] = [];
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

  for (const key of allKeys) {
    if (options.ignoreAttrs?.includes(key)) continue;
    if (options.watchAttrs && !options.watchAttrs.includes(key)) continue;

    const fromVal = before[key];
    const toVal = after[key];
    if (fromVal !== toVal) {
      changes.push({ key, from: fromVal, to: toVal });
    }
  }

  return changes;
}

function isInScope(path: string, scope: string): boolean {
  return path.startsWith(scope);
}

export function diffTrees(
  before: UiNode,
  after: UiNode,
  options: DiffOptions = {},
): TreeDiff {
  const beforeMap = new Map<string, IdentifiedNode>();
  const afterMap = new Map<string, IdentifiedNode>();

  buildIdentityMap(before, '', '', 0, beforeMap);
  buildIdentityMap(after, '', '', 0, afterMap);

  const added: NodeSummary[] = [];
  const removed: NodeSummary[] = [];
  const changed: NodeChange[] = [];
  const moved: NodeMove[] = [];
  let unchanged = 0;

  // Find removed and changed nodes
  for (const [identity, beforeEntry] of beforeMap) {
    if (options.scope && !isInScope(beforeEntry.path, options.scope)) continue;

    const afterEntry = afterMap.get(identity);
    if (!afterEntry) {
      removed.push(summarize(beforeEntry.node, beforeEntry.path));
      continue;
    }

    const attrChanges = diffAttrs(
      beforeEntry.node.attrs,
      afterEntry.node.attrs,
      options,
    );

    if (attrChanges.length > 0) {
      changed.push({
        path: afterEntry.path,
        tag: afterEntry.node.tag,
        changes: attrChanges,
      });
    } else {
      unchanged++;
    }

    // Check for moves (same identity, different index, same parent)
    if (
      beforeEntry.parentIdentity === afterEntry.parentIdentity &&
      beforeEntry.index !== afterEntry.index
    ) {
      moved.push({
        path: afterEntry.path,
        tag: afterEntry.node.tag,
        fromIndex: beforeEntry.index,
        toIndex: afterEntry.index,
      });
    }
  }

  // Find added nodes
  for (const [identity, afterEntry] of afterMap) {
    if (options.scope && !isInScope(afterEntry.path, options.scope)) continue;

    if (!beforeMap.has(identity)) {
      added.push(summarize(afterEntry.node, afterEntry.path));
    }
  }

  return { added, removed, changed, moved, unchanged };
}

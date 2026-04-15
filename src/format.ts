import type { TreeDiff, NodeSummary, NodeChange, FormatOptions } from './types.js';

function shortPath(path: string): string {
  const parts = path.split(' > ');
  if (parts.length <= 3) return path;
  return parts.slice(-3).join(' > ');
}

function formatAttrsSummary(attrs: Record<string, string>): string {
  const entries = Object.entries(attrs).slice(0, 4);
  if (entries.length === 0) return '';
  const parts = entries.map(([k, v]) => `${k}="${v}"`);
  return ` [${parts.join(', ')}]`;
}

function formatAddedCompact(node: NodeSummary): string {
  return `+ ${shortPath(node.path)}${formatAttrsSummary(node.attrs)}`;
}

function formatRemovedCompact(node: NodeSummary): string {
  return `- ${shortPath(node.path)}${formatAttrsSummary(node.attrs)}`;
}

function formatChangedCompact(change: NodeChange): string {
  const lines: string[] = [];
  for (const c of change.changes) {
    const from = c.from === undefined ? '(none)' : `"${c.from}"`;
    const to = c.to === undefined ? '(none)' : `"${c.to}"`;
    lines.push(`~ ${shortPath(change.path)} ${c.key}: ${from} → ${to}`);
  }
  return lines.join('\n');
}

function formatAddedFull(node: NodeSummary): string {
  const lines = [`  + ${node.path}`];
  for (const [k, v] of Object.entries(node.attrs)) {
    lines.push(`      ${k}="${v}"`);
  }
  return lines.join('\n');
}

function formatRemovedFull(node: NodeSummary): string {
  const lines = [`  - ${node.path}`];
  for (const [k, v] of Object.entries(node.attrs)) {
    lines.push(`      ${k}="${v}"`);
  }
  return lines.join('\n');
}

function formatChangedFull(change: NodeChange): string {
  const lines = [`  ~ ${change.path}`];
  for (const c of change.changes) {
    const from = c.from === undefined ? '(none)' : `"${c.from}"`;
    const to = c.to === undefined ? '(none)' : `"${c.to}"`;
    lines.push(`      ${c.key}: ${from} → ${to}`);
  }
  return lines.join('\n');
}

export function formatDiff(diff: TreeDiff, options: FormatOptions = {}): string {
  if (options.compact) {
    return formatCompact(diff);
  }
  return formatFull(diff);
}

function formatCompact(diff: TreeDiff): string {
  const lines: string[] = [];

  for (const node of diff.added) {
    lines.push(formatAddedCompact(node));
  }
  for (const node of diff.removed) {
    lines.push(formatRemovedCompact(node));
  }
  for (const change of diff.changed) {
    lines.push(formatChangedCompact(change));
  }
  for (const move of diff.moved) {
    lines.push(`↕ ${shortPath(move.path)} moved from index ${move.fromIndex} → ${move.toIndex}`);
  }

  return lines.join('\n');
}

function formatFull(diff: TreeDiff): string {
  const summary = [
    `Tree Diff: ${diff.added.length} added`,
    `${diff.removed.length} removed`,
    `${diff.changed.length} changed`,
    `${diff.moved.length} moved`,
    `${diff.unchanged} unchanged`,
  ].join(', ');

  const sections: string[] = [summary];

  if (diff.added.length > 0) {
    sections.push('');
    sections.push('Added:');
    for (const node of diff.added) {
      sections.push(formatAddedFull(node));
    }
  }

  if (diff.removed.length > 0) {
    sections.push('');
    sections.push('Removed:');
    for (const node of diff.removed) {
      sections.push(formatRemovedFull(node));
    }
  }

  if (diff.changed.length > 0) {
    sections.push('');
    sections.push('Changed:');
    for (const change of diff.changed) {
      sections.push(formatChangedFull(change));
    }
  }

  if (diff.moved.length > 0) {
    sections.push('');
    sections.push('Moved:');
    for (const move of diff.moved) {
      sections.push(`  ↕ ${move.path} (index ${move.fromIndex} → ${move.toIndex})`);
    }
  }

  return sections.join('\n');
}

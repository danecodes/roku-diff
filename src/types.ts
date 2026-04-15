export interface TreeDiff {
  added: NodeSummary[];
  removed: NodeSummary[];
  changed: NodeChange[];
  moved: NodeMove[];
  unchanged: number;
}

export interface NodeSummary {
  path: string;
  tag: string;
  attrs: Record<string, string>;
}

export interface NodeChange {
  path: string;
  tag: string;
  changes: AttrChange[];
}

export interface AttrChange {
  key: string;
  from: string | undefined;
  to: string | undefined;
}

export interface NodeMove {
  path: string;
  tag: string;
  fromIndex: number;
  toIndex: number;
}

export interface DiffOptions {
  ignoreAttrs?: string[];
  watchAttrs?: string[];
  scope?: string;
}

export interface FormatOptions {
  compact?: boolean;
}

export interface SerializedNode {
  tag: string;
  attrs: Record<string, string>;
  children: SerializedNode[];
}

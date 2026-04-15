import type { UiNode } from '@danecodes/roku-ecp';
import type { SerializedNode } from './types.js';

export function serialize(node: UiNode): SerializedNode {
  return {
    tag: node.tag,
    attrs: { ...node.attrs },
    children: node.children.map(serialize),
  };
}

export function deserialize(data: SerializedNode, parent?: UiNode): UiNode {
  const node: UiNode = {
    tag: data.tag,
    attrs: { ...data.attrs },
    children: [],
    parent,
  };
  if (data.attrs.name || data.attrs.id) {
    node.name = data.attrs.name || data.attrs.id;
  }
  node.children = data.children.map((child) => deserialize(child, node));
  return node;
}

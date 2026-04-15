import { readFile, writeFile } from 'node:fs/promises';
import type { UiNode } from '@danecodes/roku-ecp';
import {
  type EcpClient,
  parseUiXml,
  waitForStable,
} from '@danecodes/roku-ecp';
import { diffTrees } from './diff.js';
import { serialize, deserialize } from './serialize.js';
import type { TreeDiff, DiffOptions, SerializedNode } from './types.js';

export class DiffCapture {
  constructor(private client: EcpClient) {}

  async snapshot(): Promise<UiNode> {
    const xml = await this.client.queryAppUi();
    return parseUiXml(xml);
  }

  diff(before: UiNode, after: UiNode, options?: DiffOptions): TreeDiff {
    return diffTrees(before, after, options);
  }

  async around(
    action: () => Promise<void>,
    options?: DiffOptions,
  ): Promise<TreeDiff> {
    const before = await this.snapshot();
    await action();
    await waitForStable(() =>
      this.client.queryAppUi().then(parseUiXml),
    );
    const after = await this.snapshot();
    return diffTrees(before, after, options);
  }

  async save(path: string): Promise<void> {
    const tree = await this.snapshot();
    const data = serialize(tree);
    await writeFile(path, JSON.stringify(data, null, 2));
  }

  async diffFrom(path: string, options?: DiffOptions): Promise<TreeDiff> {
    const saved = await loadSnapshot(path);
    const current = await this.snapshot();
    return diffTrees(saved, current, options);
  }

  async diffFiles(
    pathA: string,
    pathB: string,
    options?: DiffOptions,
  ): Promise<TreeDiff> {
    const [a, b] = await Promise.all([loadSnapshot(pathA), loadSnapshot(pathB)]);
    return diffTrees(a, b, options);
  }
}

export async function loadSnapshot(path: string): Promise<UiNode> {
  const raw = await readFile(path, 'utf-8');
  const data: SerializedNode = JSON.parse(raw);
  return deserialize(data);
}

export async function saveSnapshot(node: UiNode, path: string): Promise<void> {
  const data = serialize(node);
  await writeFile(path, JSON.stringify(data, null, 2));
}

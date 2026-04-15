import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DiffCapture } from '../capture.js';
import type { UiNode } from '@danecodes/roku-ecp';

// Build a simple XML string that parseUiXml can handle
function makeXml(tag: string, attrs: Record<string, string> = {}, inner = ''): string {
  const attrStr = Object.entries(attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');
  return `<${tag}${attrStr ? ' ' + attrStr : ''}>${inner}</${tag}>`;
}

function wrapXml(content: string): string {
  return `<app-ui><status>OK</status><topscreen><plugin><screen>${content}</screen></plugin></topscreen></app-ui>`;
}

describe('DiffCapture', () => {
  let mockClient: any;
  let xmlCallCount: number;

  beforeEach(() => {
    xmlCallCount = 0;
    mockClient = {
      queryAppUi: vi.fn(),
    };
  });

  it('snapshot() returns a parsed UiNode', async () => {
    const xml = wrapXml(makeXml('HomePage', { name: 'home' }));
    mockClient.queryAppUi.mockResolvedValue(xml);

    const capture = new DiffCapture(mockClient);
    const tree = await capture.snapshot();
    expect(tree.tag).toBe('HomePage');
  });

  it('diff() compares two snapshots', async () => {
    const xmlBefore = wrapXml(
      makeXml('Root', {}, makeXml('Button', { name: 'btn', focused: 'false' })),
    );
    const xmlAfter = wrapXml(
      makeXml('Root', {}, makeXml('Button', { name: 'btn', focused: 'true' })),
    );

    mockClient.queryAppUi
      .mockResolvedValueOnce(xmlBefore)
      .mockResolvedValueOnce(xmlAfter);

    const capture = new DiffCapture(mockClient);
    const before = await capture.snapshot();
    const after = await capture.snapshot();
    const diff = capture.diff(before, after);

    expect(diff.changed).toHaveLength(1);
    expect(diff.changed[0].changes[0].key).toBe('focused');
  });

  it('around() captures before and after an action', async () => {
    const btnBefore = makeXml('Button', { name: 'btn', focused: 'true', text: 'before' });
    const btnAfter = makeXml('Button', { name: 'btn', focused: 'true', text: 'after' });
    const xmlBefore = wrapXml(makeXml('Root', {}, btnBefore));
    const xmlAfter = wrapXml(makeXml('Root', {}, btnAfter));

    // before snapshot, then waitForStable polls (2x same = stable), then after snapshot
    mockClient.queryAppUi
      .mockResolvedValueOnce(xmlBefore)
      .mockResolvedValueOnce(xmlAfter)
      .mockResolvedValueOnce(xmlAfter)
      .mockResolvedValueOnce(xmlAfter);

    const capture = new DiffCapture(mockClient);
    const action = vi.fn().mockResolvedValue(undefined);
    const diff = await capture.around(action);

    expect(action).toHaveBeenCalledOnce();
    expect(diff.changed.length).toBeGreaterThanOrEqual(1);
  });
});

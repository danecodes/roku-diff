#!/usr/bin/env node

import { program } from 'commander';
import { EcpClient, parseUiXml } from '@danecodes/roku-ecp';
import { DiffCapture, loadSnapshot, saveSnapshot } from './capture.js';
import { diffTrees } from './diff.js';
import { formatDiff } from './format.js';
import { serialize } from './serialize.js';
import { readFile, writeFile } from 'node:fs/promises';
import * as readline from 'node:readline/promises';
import type { DiffOptions } from './types.js';

function parseList(val: string): string[] {
  return val.split(',').map((s) => s.trim());
}

function buildDiffOptions(opts: {
  ignore?: string;
  watch?: string;
  scope?: string;
}): DiffOptions {
  const diffOpts: DiffOptions = {};
  if (opts.ignore) diffOpts.ignoreAttrs = parseList(opts.ignore);
  if (opts.watch) diffOpts.watchAttrs = parseList(opts.watch);
  if (opts.scope) diffOpts.scope = opts.scope;
  return diffOpts;
}

function output(diff: ReturnType<typeof diffTrees>, format: string): void {
  if (format === 'json') {
    console.log(JSON.stringify(diff, null, 2));
  } else {
    console.log(formatDiff(diff, { compact: format === 'compact' }));
  }
}

program
  .name('roku-diff')
  .description('UI tree diff tool for Roku SceneGraph')
  .option('--device <ip>', 'Roku device IP address', '192.168.0.30');

program
  .command('snapshot <file>')
  .description('Capture the current UI tree to a JSON file')
  .action(async (file: string) => {
    const ip = program.opts().device;
    const client = new EcpClient(ip);
    const xml = await client.queryAppUi();
    const tree = parseUiXml(xml);
    await saveSnapshot(tree, file);
    console.log(`Snapshot saved to ${file}`);
  });

program
  .command('diff <fileA> [fileB]')
  .description('Diff two snapshots, or a snapshot against the live device')
  .option('--live', 'Diff first file against the live device')
  .option('--ignore <attrs>', 'Comma-separated attributes to ignore')
  .option('--watch <attrs>', 'Comma-separated attributes to watch (ignore all others)')
  .option('--scope <path>', 'Scope diff to a subtree path')
  .option('--format <type>', 'Output format: text, compact, json', 'text')
  .action(async (fileA: string, fileB: string | undefined, opts) => {
    const diffOpts = buildDiffOptions(opts);

    if (opts.live || !fileB) {
      const ip = program.opts().device;
      const client = new EcpClient(ip);
      const capture = new DiffCapture(client);
      const diff = await capture.diffFrom(fileA, diffOpts);
      output(diff, opts.format);
    } else {
      const [a, b] = await Promise.all([
        loadSnapshot(fileA),
        loadSnapshot(fileB),
      ]);
      const diff = diffTrees(a, b, diffOpts);
      output(diff, opts.format);
    }
  });

program
  .command('watch')
  .description('Interactive: snapshot, wait for action, snapshot, diff')
  .option('--ignore <attrs>', 'Comma-separated attributes to ignore')
  .option('--watch <attrs>', 'Comma-separated attributes to watch')
  .option('--scope <path>', 'Scope diff to a subtree path')
  .option('--format <type>', 'Output format: text, compact, json', 'text')
  .action(async (opts) => {
    const ip = program.opts().device;
    const client = new EcpClient(ip);
    const capture = new DiffCapture(client);
    const diffOpts = buildDiffOptions(opts);

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    try {
      while (true) {
        const before = await capture.snapshot();
        console.log(
          'Snapshot captured. Perform an action on the device, then press Enter...',
        );
        await rl.question('');
        console.log('Capturing after state...');
        const after = await capture.snapshot();
        const diff = capture.diff(before, after, diffOpts);
        console.log('');
        output(diff, opts.format);
        console.log('');
      }
    } finally {
      rl.close();
    }
  });

program.parse();

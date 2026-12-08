import { parseArgs } from 'node:util';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseProjectFromFile } from '../lib/parse.js';
import { emitProject } from '../lib/emit.js';

/**
 * Verify that every native config file on disk matches what synx-config would
 * emit from project.synx. Exits non-zero on any drift — for CI / pre-commit.
 */
export function checkCmd(argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      file: { type: 'string', short: 'f' },
      cwd: { type: 'string' },
    },
    strict: true,
    allowPositionals: true,
  });

  const cwd = values.cwd ? resolve(values.cwd) : process.cwd();
  const filePath = resolve(cwd, values.file ?? 'project.synx');
  if (!existsSync(filePath)) {
    console.error(`synx-config check: file not found: ${filePath}`);
    return 1;
  }

  let config;
  try {
    config = parseProjectFromFile(filePath);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`synx-config check: parse failed — ${msg}`);
    return 1;
  }

  const only = positionals.length > 0 ? new Set(positionals) : undefined;
  const files = emitProject(config, { only });

  let drift = 0;
  for (const f of files) {
    const outAbs = resolve(cwd, f.path);
    if (!existsSync(outAbs)) {
      console.error(`  MISSING  ${f.path}`);
      drift++;
      continue;
    }
    const onDisk = readFileSync(outAbs, 'utf-8');
    if (onDisk !== f.content) {
      console.error(`  DRIFT    ${f.path}`);
      drift++;
    } else {
      console.log(`  OK       ${f.path}`);
    }
  }

  if (drift > 0) {
    console.error(`synx-config check: ${drift} file(s) out of date. Run "synx-config emit" to regenerate.`);
    return 1;
  }
  console.log(`synx-config check: all ${files.length} file(s) up to date`);
  return 0;
}
